import {
  GEAR_SETS,
  SHIELD_BREAK_STUN_CAP_SECONDS,
  type GearSetId,
  type RelicId,
  type SetBonusId,
} from "../../contracts/gear.ts";
import type { SimEvent } from "../../contracts/simEvents.ts";
import { relicEffects, setBonusEffects } from "../../data/gear/aggregate.ts";
import type {
  ContentEffect,
  EffectTrigger,
  TriggeredAction,
} from "../../data/schema.ts";
import type { HitSource } from "../definitions.ts";
import type { SimRuntime } from "../state.ts";
import type { ReactionQueue } from "./reactions.ts";
import { hasAny } from "./tags.ts";

type TriggeredEffect = Extract<ContentEffect, { kind: "triggered" }>;
type SetTrigger = Extract<SimEvent, { type: "setTriggered" }>["trigger"];

interface SourcedEffect {
  readonly setId: GearSetId | null;
  readonly effect: ContentEffect;
}

function sourcedEffects(
  setBonusIds: readonly SetBonusId[],
  relicId: RelicId | null,
): SourcedEffect[] {
  return [
    ...GEAR_SETS.flatMap((setId) =>
      setBonusEffects(
        setBonusIds.filter((id) => id.startsWith(`${setId}-`)),
      ).map((effect) => ({ setId, effect })),
    ),
    ...relicEffects(relicId).map((effect) => ({ setId: null, effect })),
  ];
}

const SUPPORTED: Readonly<
  Partial<Record<EffectTrigger, TriggeredAction["kind"]>>
> = {
  hit: "strike",
  buffCast: "shield",
  shieldBreak: "stun",
  waveStart: "shield",
  dash: "empower",
};
const EMPOWER_STATS = ["damagePct", "attackSpeedPct"];

function assertSupported(effect: TriggeredEffect): void {
  const { trigger, action, chance } = effect;
  const supported =
    chance === 1 &&
    SUPPORTED[trigger] === action.kind &&
    (action.kind !== "empower" || EMPOWER_STATS.includes(action.bonus.stat));
  if (!supported) {
    throw new Error(`Unsupported gear trigger: ${trigger} ${action.kind}`);
  }
}

export class GearTriggers {
  private readonly effects: readonly TriggeredEffect[];
  private readonly setIds: readonly (GearSetId | null)[];
  private readonly cooldowns: Float64Array;
  private readonly boosts: Float64Array;
  private readonly boostSeconds: Float64Array;

  constructor(
    private readonly rt: SimRuntime,
    private readonly queue: ReactionQueue,
  ) {
    const triggered = sourcedEffects(rt.setBonusIds, rt.relicId).flatMap(
      ({ setId, effect }) =>
        effect.kind === "triggered" ? [{ setId, effect }] : [],
    );
    this.effects = triggered.map(({ effect }) => effect);
    this.setIds = triggered.map(({ setId }) => setId);
    this.effects.forEach(assertSupported);
    this.cooldowns = new Float64Array(this.effects.length);
    this.boosts = new Float64Array(this.effects.length);
    this.boostSeconds = new Float64Array(this.effects.length);
    this.fire("waveStart");
  }

  tick(): void {
    const { dt } = this.rt;
    for (let index = 0; index < this.effects.length; index += 1) {
      this.cooldowns[index] = Math.max(0, this.cooldowns[index]! - dt);
      this.boostSeconds[index] = Math.max(0, this.boostSeconds[index]! - dt);
    }
  }

  bonus(stat: "damagePct" | "attackSpeedPct"): number {
    let total = 0;
    for (let index = 0; index < this.effects.length; index += 1) {
      const { action } = this.effects[index]!;
      if (this.boostSeconds[index]! <= 1e-6) continue;
      if (action.kind !== "empower" || action.bonus.stat !== stat) continue;
      total += this.boosts[index]!;
    }
    return total;
  }

  onHit(slot: number, source: HitSource): void {
    const { x, z } = this.rt.enemies.buffer;
    for (let index = 0; index < this.effects.length; index += 1) {
      const effect = this.effects[index]!;
      const { action } = effect;
      if (effect.trigger !== "hit" || action.kind !== "strike") continue;
      if (this.cooldowns[index]! > 1e-6) continue;
      if (effect.tags.length > 0 && !hasAny(source.tags, effect.tags)) {
        continue;
      }
      this.cooldowns[index] = effect.cooldownSeconds;
      this.announceSet(index, "hit", x[slot]!, z[slot]!);
      this.queue.strike(
        x[slot]!,
        z[slot]!,
        action.radius,
        source,
        source.damage * action.damagePct,
        action.tags,
      );
    }
  }

  fire(trigger: "buffCast" | "waveStart" | "dash"): void {
    for (let index = 0; index < this.effects.length; index += 1) {
      const effect = this.effects[index]!;
      if (effect.trigger !== trigger || this.cooldowns[index]! > 1e-6) {
        continue;
      }
      this.cooldowns[index] = effect.cooldownSeconds;
      if (trigger === "buffCast") this.announceAtHero(index, trigger);
      this.resolve(index, effect.action);
    }
  }

  onShieldBreak(): void {
    let seconds = 0;
    let radius = 0;
    for (let index = 0; index < this.effects.length; index += 1) {
      const effect = this.effects[index]!;
      const { action } = effect;
      if (effect.trigger !== "shieldBreak" || action.kind !== "stun") continue;
      if (this.cooldowns[index]! > 1e-6) continue;
      this.cooldowns[index] = effect.cooldownSeconds;
      this.announceAtHero(index, "shieldBreak");
      seconds = Math.max(seconds, action.seconds);
      radius = Math.max(radius, action.radius);
    }
    if (seconds <= 0) return;
    const { x, z } = this.rt.snapshot.hero;
    this.queue.stun(
      x,
      z,
      radius,
      Math.min(SHIELD_BREAK_STUN_CAP_SECONDS, seconds),
    );
  }

  private announceAtHero(index: number, trigger: SetTrigger): void {
    const { x, z } = this.rt.snapshot.hero;
    this.announceSet(index, trigger, x, z);
  }

  private announceSet(
    index: number,
    trigger: SetTrigger,
    x: number,
    z: number,
  ): void {
    const setId = this.setIds[index];
    if (!setId) return;
    const event = this.rt.events.emit("setTriggered");
    event.setId = setId;
    event.trigger = trigger;
    event.x = x;
    event.z = z;
  }

  private resolve(index: number, action: TriggeredAction): void {
    const { hero } = this.rt.snapshot;
    if (action.kind === "shield") {
      this.rt.addShield(Math.round(hero.maxHp * action.maxHpPct));
    } else if (action.kind === "empower") {
      this.boosts[index] = action.bonus.value;
      this.boostSeconds[index] = action.seconds;
    }
  }
}

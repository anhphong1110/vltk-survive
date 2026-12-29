import { VFX_SHEETS, type SheetName } from '../../src/art/effects/vfxSheets.ts'
import { HERO_HEIGHT_SU, HIP_ABOVE_FEET } from '../../src/art/figures/hero.ts'
import { foeArt } from '../../src/art/manifest.ts'
import type { HostileKindId } from '../../src/contracts/enemies.ts'
import type { Clip } from '../../src/battle/effects/clips.ts'
import { effectsOf } from '../../src/battle/effects/combatEffects.ts'
import type { BattleEffect, EffectContext } from '../../src/battle/effects/effectTypes.ts'
import { drawSkillEntities, type EntityFrame } from '../../src/battle/effects/skillEntities.ts'
import { createSkillMemory } from '../../src/battle/effects/skillMemory.ts'
import type { LayerName } from '../../src/battle/layers.ts'
import type { SimEvent } from '../../src/contracts/simEvents.ts'
import type { SimInput } from '../../src/contracts/index.ts'
import {
  SKILL_VARIANT_LEVEL,
  type ActiveSkillId,
  type BuffSkillId,
  type LearnedActiveSkill,
  type SkillVariantId,
} from '../../src/contracts/skills.ts'
import { ALL_SKILL_SPECS } from '../../src/data/skills/catalog.ts'
import type { HeroBuild } from '../../src/shell/battleRenderer.ts'
import { BOSS, createGearArena, DUMMY } from '../unit/legendary.harness.ts'
import { bareBuild } from './bareBuild.ts'
import { recordLayers, type Drawn } from './recorder.ts'

export interface Foe {
  dx: number
  dz: number
  hp?: number
  boss?: boolean
}

export const FOES: readonly Foe[] = [
  { dx: 70, dz: 0 },
  { dx: 110, dz: 40 },
  { dx: -60, dz: 30 },
]

export type Sprite = Extract<Drawn, { kind: 'sprite' }>

export interface Frame {
  tick: number
  events: SimEvent[]
  clips: Clip[]
  areaCues: number[]
  sprites: (Sprite & { layer: LayerName })[]
  drawn: ReadonlySet<number>
  outlines: number
}

const ENTITY_LAYERS: readonly LayerName[] = ['playerFields', 'groundEffects', 'air', 'airUnderWarnings', 'projectiles']

export const learned = (skillId: ActiveSkillId, variantId: SkillVariantId | null): LearnedActiveSkill =>
  variantId === null ? { skillId, level: 1, variantId } : { skillId, level: SKILL_VARIANT_LEVEL, variantId }

export const clipsOf = (effects: readonly BattleEffect[]): Clip[] =>
  effects.flatMap((effect) => (effect.kind === 'clip' ? [effect.clip] : []))

const FIRE_SKILLS = new Set(ALL_SKILL_SPECS.filter(({ sect }) => sect === 'lietHoa').map(({ id }) => id))

export function stage(build: HeroBuild, foes: readonly Foe[] = FOES) {
  const fire = [...build.activeSkills, ...build.buffSkills].some(({ skillId }) => FIRE_SKILLS.has(skillId))
  const arena = createGearArena({
    ...(fire && { school: 'lietHoa' as const }),
    actives: build.activeSkills,
    buffs: build.buffSkills.map(({ skillId }) => skillId),
    legendaries: build.gear.legendaryEffectIds,
    manuals: build.manualIds,
  })
  const hero = arena.sim.snapshot.hero
  const enemies = foes.map(({ dx, dz, hp, boss }) => {
    const enemy = arena.spawn(hero.x + dx, hero.z + dz, boss ? BOSS : DUMMY)
    if (hp !== undefined) arena.rt.enemies.hp[enemy.slot] = hp
    return enemy
  })
  const context: EffectContext = {
    world: arena.sim.snapshot,
    build,
    quality: 'medium',
    reducedMotion: false,
    memory: createSkillMemory(),
  }

  const entityFrame = (played: BattleEffect[], overrides: Partial<EntityFrame> = {}): EntityFrame => ({
    world: arena.sim.snapshot,
    build: context.build,
    memory: context.memory,
    alpha: 1,
    seconds: arena.sim.snapshot.elapsedSeconds,
    warnings: [],
    calm: false,
    reduceFlash: false,
    play: (effects) => played.push(...effects),
    ...overrides,
  })

  const draw = (overrides: Partial<EntityFrame> = {}) => {
    const record = recordLayers()
    const played: BattleEffect[] = []
    const drawn = drawSkillEntities(record.layers, entityFrame(played, overrides))
    const sprites = ENTITY_LAYERS.flatMap((layer) =>
      record.drawn(layer).flatMap((item) => (item.kind === 'sprite' ? [{ ...item, layer }] : [])),
    )
    const outlines = record.drawn('playerFields').filter(({ kind }) => kind === 'outline').length
    return { drawn, sprites, outlines, clips: clipsOf(played) }
  }

  const step = (input: Partial<SimInput> = {}): Frame => {
    const events = arena.run(1, input).map(({ event }) => event)
    const effects = events.flatMap((event) => effectsOf(event, context))
    const areaCues = effects.flatMap((effect) =>
      (effect.kind === 'cue' && effect.look === 'area' ? [effect.area.radius] : []))
    const picture = draw()
    context.memory.foes.note(arena.sim.snapshot)
    return { tick: arena.sim.snapshot.tick, events, areaCues, ...picture, clips: [...clipsOf(effects), ...picture.clips] }
  }

  const run = (ticks: number, input?: Partial<SimInput>): Frame[] => Array.from({ length: ticks }, () => step(input))

  const runUntil = (done: (frame: Frame) => boolean, limit = 900): Frame[] => {
    const frames: Frame[] = []
    while (frames.length < limit) {
      const frame = step()
      frames.push(frame)
      if (done(frame)) return frames
    }
    throw new Error('the stage never reached the awaited frame')
  }

  return { arena, context, enemies, draw, step, run, runUntil }
}

export const activeStage = (skillId: ActiveSkillId, variantId: SkillVariantId | null, foes?: readonly Foe[]) =>
  stage(bareBuild({ activeSkills: [learned(skillId, variantId)] }), foes)

export const buffStage = (skillId: BuffSkillId, foes?: readonly Foe[]) =>
  stage(bareBuild({ buffSkills: [{ skillId, level: 1 }] }), foes)

export const sheetKey = (sheet: SheetName) => `${sheet}.webp`

export const radiusDrawn = (sheet: SheetName, sprite: Sprite) => sprite.options.scale! * VFX_SHEETS[sheet].radius

export const foeHip = (kind: HostileKindId) => (foeArt(kind, 'kim').heightSu * HIP_ABOVE_FEET) / HERO_HEIGHT_SU

export const castTickOf = (frames: readonly Frame[]): number =>
  (frames.find(({ events }) =>
    events.some((event) => event.type === 'skillPhaseStarted' && event.phase === 'active'),
  ) ?? frames[0]!).tick

export function silhouette(frames: readonly Frame[]): string[] {
  const cast = castTickOf(frames)
  return frames.flatMap(({ tick, clips, sprites }) =>
    [
      ...clips.map(
        ({ book, width, life, delay = 0 }) =>
          `${book.key} w${Math.round(width)} l${life.toFixed(2)} d${delay.toFixed(2)}`,
      ),
      ...sprites.map(
        ({ key, options }) => `${key} w${Math.round(options.width ?? options.scale! * 100)}`,
      ),
    ].sort().map((name) => `t${tick - cast} ${name}`),
  )
}

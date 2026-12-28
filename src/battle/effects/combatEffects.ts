import type { ElementId } from '../../contracts/elements.ts'
import type { SimEvent } from '../../contracts/simEvents.ts'
import type { SkillId } from '../../contracts/skills.ts'
import type { GroundPoint } from '../../shell/groundProjection.ts'
import type { Clip } from './clips.ts'
import {
  CALM_LIFE_MS,
  isCalm,
  type BattleEffect,
  type CueLook,
  type EffectContext,
  type GroundArea,
} from './effectTypes.ts'
import { huyenLoiClips, huyenLoiDamage, huyenLoiKill, huyenLoiWindup } from './huyenLoi/index.ts'
import { recordCast, recordOf, variantOf } from './skillMemory.ts'
import {
  M30_SWAP_CUE_MS,
  SHIELD_BREAK_PULSE_SU,
  SKILL_VFX_SPECS,
  skillNovaRadiusSu,
  skillRadiusSu,
} from './skillVfxCatalog.ts'

const HIT_RADIUS_SU = 26
const CRIT_RADIUS_SCALE = 1.6
const KILL_RADIUS_SU = 44
const HERO_HIT_RADIUS_SU = 40
const DASH_RADIUS_SU = 32
const SHATTER_RADIUS_SU = 56
const HIT_MS = 180
const CRIT_MS = 260
const SHATTER_MS = 360
const DEFAULT_BURST_MS = 320
const MAX_PLAYER_BURST_MS = 380
const SWAP_RADIUS_PER_BOSS_RADIUS = 3
const SWAP_BOSS_ID = 'voDienTongSu'
const HIGH_QUALITY = { radiusScale: 1.25, durationScale: 1.4 }
const PLAIN_QUALITY = { radiusScale: 1, durationScale: 1 }

type EventOf<Type extends SimEvent['type']> = Extract<SimEvent, { type: Type }>

const burstScales = ({ quality }: EffectContext) => (quality === 'high' ? HIGH_QUALITY : PLAIN_QUALITY)

function cue(
  context: EffectContext,
  look: CueLook,
  area: GroundArea,
  element: ElementId,
  lifeMs: number,
  followUid?: number,
): BattleEffect {
  const capped = isCalm(context) ? Math.min(lifeMs, CALM_LIFE_MS) : lifeMs
  return { kind: 'cue', look, area, element, lifeMs: capped, ...(followUid !== undefined && { followUid }) }
}

function damageEffects(event: EventOf<'enemyDamaged'>, context: EffectContext): BattleEffect[] {
  const { critical, element, x, z } = event
  const effects = asEffects(huyenLoiDamage(event, context))
  if (context.quality === 'low' && !critical) return effects
  const { radiusScale, durationScale } = burstScales(context)
  const radius = HIT_RADIUS_SU * (critical ? CRIT_RADIUS_SCALE : 1) * radiusScale
  const lifeMs = (critical ? CRIT_MS : HIT_MS) * durationScale
  return [...effects, cue(context, critical ? 'crit' : 'hit', { x, z, radius }, element, lifeMs)]
}

function killEffects(event: EventOf<'enemyKilled'>, context: EffectContext): BattleEffect[] {
  const effects = asEffects(huyenLoiKill(event, context))
  if (context.quality === 'low') return effects
  const { x, z } = event
  const { radiusScale, durationScale } = burstScales(context)
  const lifeMs = Math.min(DEFAULT_BURST_MS * durationScale, MAX_PLAYER_BURST_MS)
  return [...effects, cue(context, 'kill', { x, z, radius: KILL_RADIUS_SU * radiusScale }, 'kim', lifeMs)]
}

function shieldBreakEffects(context: EffectContext): BattleEffect[] {
  const { x, z } = context.world.hero
  return [
    cue(context, 'shatter', { x, z, radius: SHATTER_RADIUS_SU }, 'kim', SHATTER_MS),
    cue(context, 'pulse', { x, z, radius: SHIELD_BREAK_PULSE_SU }, 'kim', MAX_PLAYER_BURST_MS),
  ]
}

function swapEffects({ bossId, enemyUid, element }: EventOf<'bossPhaseChanged'>, context: EffectContext): BattleEffect[] {
  if (bossId !== SWAP_BOSS_ID) return []
  const { enemies } = context.world
  const index = enemies.uid.subarray(0, enemies.count).indexOf(enemyUid)
  if (index < 0) return []
  const area = {
    x: enemies.x[index]!,
    z: enemies.z[index]!,
    radius: enemies.radius[index]! * SWAP_RADIUS_PER_BOSS_RADIUS,
  }
  return [cue(context, 'swap', area, element, M30_SWAP_CUE_MS, enemyUid)]
}

const asEffects = (clips: readonly Clip[]): BattleEffect[] => clips.map((clip) => ({ kind: 'clip', clip }))

const areaCue = (skillId: SkillId, area: GroundArea, context: EffectContext) => {
  const { element, lifetimeMs } = SKILL_VFX_SPECS[skillId]
  return cue(context, 'area', area, element, lifetimeMs)
}

function skillEffects(skillId: SkillId, area: GroundArea, context: EffectContext): BattleEffect[] {
  const effects = asEffects(huyenLoiClips(skillId, area, context))
  return area.radius > 0 ? [areaCue(skillId, area, context), ...effects] : effects
}

function circleEffects(skillId: SkillId, { x, z }: GroundPoint, radiusScale: number, context: EffectContext): BattleEffect[] {
  const radius = skillRadiusSu(skillId, variantOf(context.build, skillId)) ?? 0
  return skillEffects(skillId, { x, z, radius: radius * radiusScale }, context)
}

function castEffects(event: EventOf<'skillPhaseStarted'>, context: EffectContext): BattleEffect[] {
  const { skillId, radiusScale, x, z } = event
  recordCast(context.memory, context.build, event, context.world.tick)
  if (event.coneHalfAngleRadians > 0) {
    const sector = { x, z, radius: event.range, facing: event.facingRadians, halfAngle: event.coneHalfAngleRadians }
    return skillEffects(skillId, sector, context)
  }
  const { anchor, kind } = SKILL_VFX_SPECS[skillId]
  const center = anchor === 'target' || kind === 'ground' ? { x: event.targetX, z: event.targetZ } : { x, z }
  const effects = circleEffects(skillId, center, radiusScale, context)
  const nova = skillNovaRadiusSu(skillId, variantOf(context.build, skillId))
  if (nova === undefined) return effects
  return [...effects, areaCue(skillId, { ...center, radius: nova * radiusScale }, context)]
}

function phaseEffects(event: EventOf<'skillPhaseStarted'>, context: EffectContext): BattleEffect[] {
  if (event.phase === 'windup') return asEffects(huyenLoiWindup(event.skillId, context))
  return event.phase === 'active' ? castEffects(event, context) : []
}

function buffEffects({ skillId, radiusScale }: EventOf<'buffStarted'>, context: EffectContext): BattleEffect[] {
  const { memory, build, world } = context
  memory.buffScales.set(skillId, radiusScale)
  recordOf(memory, build, skillId).beat = 0
  return circleEffects(skillId, world.hero, radiusScale, context)
}

export function effectsOf(event: SimEvent, context: EffectContext): BattleEffect[] {
  const { x, z } = context.world.hero
  switch (event.type) {
    case 'enemyDamaged':
      return damageEffects(event, context)
    case 'enemyKilled':
      return killEffects(event, context)
    case 'heroDamaged':
      return [cue(context, 'heroHit', { x, z, radius: HERO_HIT_RADIUS_SU }, 'hoa', DEFAULT_BURST_MS)]
    case 'heroDashed':
      return [cue(context, 'dash', { x: event.x, z: event.z, radius: DASH_RADIUS_SU }, 'thuy', DEFAULT_BURST_MS)]
    case 'heroShieldBroken':
      return shieldBreakEffects(context)
    case 'bossPhaseChanged':
      return swapEffects(event, context)
    case 'skillPhaseStarted':
      return phaseEffects(event, context)
    case 'skillStrikeLanded':
      recordOf(context.memory, context.build, event.skillId).beat += 1
      return circleEffects(event.skillId, event, event.radiusScale, context)
    case 'buffStarted':
      return buffEffects(event, context)
    default:
      return []
  }
}

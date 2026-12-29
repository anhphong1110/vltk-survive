import type { ElementId } from '../../contracts/elements.ts'
import { FIXED_DT_SECONDS } from '../../contracts/constants.ts'
import type { SimEvent } from '../../contracts/simEvents.ts'
import type { SkillId } from '../../contracts/skills.ts'
import type { GroundPoint } from '../../shell/groundProjection.ts'
import { slotOfEnemy } from '../draw/enemySlots.ts'
import {
  asEffects,
  CALM_LIFE_MS,
  isCalmContext,
  type BattleEffect,
  type CueLook,
  type EffectContext,
  type GroundArea,
} from './effectTypes.ts'
import { gearClips } from './gearEffects.ts'
import { contactClips, damagedClips, killedClips, landedClips, windupClips } from './skillLooks.ts'
import { measureCastSpeed, recordCast, recordOf, variantOf, type CastRecord } from './skillMemory.ts'
import {
  M30_SWAP_CUE_MS,
  SHIELD_BREAK_PULSE_SU,
  SKILL_VFX_SPECS,
  skillActiveSeconds,
  skillEffect,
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
  const capped = isCalmContext(context) ? Math.min(lifeMs, CALM_LIFE_MS) : lifeMs
  return { kind: 'cue', look, area, element, lifeMs: capped, ...(followUid !== undefined && { followUid }) }
}

function damageEffects(event: EventOf<'enemyDamaged'>, context: EffectContext): BattleEffect[] {
  const { critical, element, x, z } = event
  const effects = asEffects(damagedClips(event, context))
  if (context.quality === 'low' && !critical) return effects
  const { radiusScale, durationScale } = burstScales(context)
  const radius = HIT_RADIUS_SU * (critical ? CRIT_RADIUS_SCALE : 1) * radiusScale
  const lifeMs = (critical ? CRIT_MS : HIT_MS) * durationScale
  return [...effects, cue(context, critical ? 'crit' : 'hit', { x, z, radius }, element, lifeMs)]
}

function killEffects(event: EventOf<'enemyKilled'>, context: EffectContext): BattleEffect[] {
  const effects = asEffects(killedClips(event, context))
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
  const index = slotOfEnemy(context.world, enemyUid)
  if (index < 0) return []
  const area = {
    x: enemies.x[index]!,
    z: enemies.z[index]!,
    radius: enemies.radius[index]! * SWAP_RADIUS_PER_BOSS_RADIUS,
  }
  return [cue(context, 'swap', area, element, M30_SWAP_CUE_MS, enemyUid)]
}

const areaCue = (skillId: SkillId, area: GroundArea, context: EffectContext) => {
  const { element, lifetimeMs } = SKILL_VFX_SPECS[skillId]
  return cue(context, 'area', area, element, lifetimeMs)
}

function skillEffects(skillId: SkillId, area: GroundArea, context: EffectContext): BattleEffect[] {
  const effects = asEffects(landedClips(skillId, area, context))
  return area.radius > 0 ? [areaCue(skillId, area, context), ...effects] : effects
}

function circleEffects(skillId: SkillId, { x, z }: GroundPoint, radiusScale: number, context: EffectContext): BattleEffect[] {
  const radius = skillRadiusSu(skillId, variantOf(context.build, skillId)) ?? 0
  return skillEffects(skillId, { x, z, radius: radius * radiusScale }, context)
}

function noteImpact(skillId: SkillId, radiusScale: number, { build, memory }: EffectContext): void {
  const radius = skillRadiusSu(skillId, variantOf(build, skillId))
  if (radius !== undefined) memory.lastImpactRadius = radius * radiusScale
}

function castStillPlaying({ memory, world }: EffectContext, skillId: SkillId): CastRecord | undefined {
  const record = memory.casts.get(skillId)
  if (!record || record.tick < 0) return undefined
  const elapsed = (world.tick - record.tick) * FIXED_DT_SECONDS
  return elapsed <= (skillActiveSeconds(skillId) ?? 0) ? record : undefined
}

const marksOnDetonation = (skillId: SkillId, { build }: EffectContext) =>
  skillEffect(skillId, variantOf(build, skillId), 'seal') !== undefined

function castShape(event: EventOf<'skillPhaseStarted'>, context: EffectContext): BattleEffect[] {
  const { skillId, radiusScale, x, z } = event
  if (marksOnDetonation(skillId, context)) return []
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

function castEffects(event: EventOf<'skillPhaseStarted'>, context: EffectContext): BattleEffect[] {
  const { memory, build, world } = context
  const castBeforeEcho = memory.echoing ? castStillPlaying(context, event.skillId) : undefined
  if (!memory.echoing) measureCastSpeed(memory, event.skillId, world.tick)
  memory.echoing = false
  noteImpact(event.skillId, event.radiusScale, context)
  recordCast(memory, build, event, world.tick)
  const effects = castShape(event, context)
  if (castBeforeEcho) memory.casts.set(event.skillId, castBeforeEcho)
  return effects
}

function phaseEffects(event: EventOf<'skillPhaseStarted'>, context: EffectContext): BattleEffect[] {
  if (event.phase === 'windup') {
    context.memory.windupTicks.set(event.skillId, context.world.tick)
    return asEffects(windupClips(event.skillId, context))
  }
  return event.phase === 'active' ? castEffects(event, context) : []
}

function strikeEffects(event: EventOf<'skillStrikeLanded'>, context: EffectContext): BattleEffect[] {
  const { skillId } = event
  const record = recordOf(context.memory, context.build, skillId)
  record.beat += 1
  const radiusScale = marksOnDetonation(skillId, context) ? record.radiusScale : event.radiusScale
  noteImpact(skillId, radiusScale, context)
  return circleEffects(skillId, event, radiusScale, context)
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
      return strikeEffects(event, context)
    case 'skillContact':
      return asEffects(contactClips(event, context))
    case 'buffStarted':
      return buffEffects(event, context)
    case 'legendaryTriggered':
      if (event.effectId === 'ngocBoiSongNgu') context.memory.echoing = true
      return asEffects(gearClips(event, context))
    case 'setTriggered':
      return asEffects(gearClips(event, context))
    default:
      return []
  }
}

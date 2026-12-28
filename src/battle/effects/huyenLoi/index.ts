import { BOOKS } from '../../../art/effects/flipbook.ts'
import type { SkillId } from '../../../contracts/skills.ts'
import { sized, type Clip } from '../clips.ts'
import { CALM_LIFE_MS, isCalm, type EffectContext, type GroundArea } from '../effectTypes.ts'
import { recordOf, rememberAt } from '../skillMemory.ts'
import { skillWindupSeconds } from '../skillVfxCatalog.ts'
import { BUFF_LOOKS } from './buffs.ts'
import { FIELD_LOOKS } from './fields.ts'
import { onHip, type DamageEvent, type KillEvent, type SkillLook } from './shared.ts'
import { STRIKE_LOOKS } from './strikes.ts'

const FLARE_WIDTH = 96

const LOOKS: Partial<Record<SkillId, SkillLook>> = { ...STRIKE_LOOKS, ...FIELD_LOOKS, ...BUFF_LOOKS }

function restrained(clips: Clip[], context: EffectContext): Clip[] {
  if (!isCalm(context)) return clips
  const undelayed = clips.filter(({ delay }) => !delay)
  return undelayed
    .filter(({ book }) => book.key === undelayed[0]!.book.key)
    .map((clip) => ({ ...clip, glow: 0, life: Math.min(clip.life, CALM_LIFE_MS / 1000) }))
}

export function huyenLoiWindup(skillId: SkillId, context: EffectContext): Clip[] {
  const windup = skillWindupSeconds(skillId)
  if (!LOOKS[skillId] || windup === undefined) return []
  const flare = { ...sized(BOOKS.cast, FLARE_WIDTH), at: onHip, life: windup, follow: true, extra: true }
  return restrained([flare], context)
}

export function huyenLoiClips(skillId: SkillId, area: GroundArea, context: EffectContext): Clip[] {
  const landed = LOOKS[skillId]?.landed
  if (!landed) return []
  return restrained(landed(area, recordOf(context.memory, context.build, skillId), context), context)
}

export function huyenLoiDamage(event: DamageEvent, context: EffectContext): Clip[] {
  const skillId = event.skillId
  return restrained((skillId && LOOKS[skillId]?.damaged?.(event, context)) || [], context)
}

export function huyenLoiKill(event: KillEvent, context: EffectContext): Clip[] {
  rememberAt(context.memory.deaths, context.world.tick, event)
  return restrained(Object.values(LOOKS).flatMap((look) => look.killed?.(event, context) ?? []), context)
}

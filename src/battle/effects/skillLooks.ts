import { BOOKS } from '../../art/effects/flipbook.ts'
import type { SkillId } from '../../contracts/skills.ts'
import type { BattleLayers } from '../layers.ts'
import { sized, type Clip } from './clips.ts'
import { CALM_LIFE_MS, isCalmContext, type EffectContext } from './effectTypes.ts'
import { HUYEN_LOI_BLADES, HUYEN_LOI_FIELDS } from './huyenLoi/entities.ts'
import { HUYEN_LOI_LOOKS } from './huyenLoi/index.ts'
import { LIET_HOA_BLADES, LIET_HOA_FIELDS, LIET_HOA_FRAMES, LIET_HOA_LOOKS, LIET_HOA_SHOTS } from './lietHoa/index.ts'
import { onHip, type ContactEvent, type DamageEvent, type KillEvent, type SkillClips, type SkillLook } from './skillClips.ts'
import type { EntityFrame } from './skillEntities.ts'
import { recordOf, rememberAt, type BladeSighting, type FieldSighting } from './skillMemory.ts'
import { skillWindupSeconds } from './skillVfxCatalog.ts'

export interface FieldLook {
  draw(layers: BattleLayers, frame: EntityFrame, sighting: FieldSighting): void
  expired?(frame: EntityFrame, sighting: FieldSighting): void
}

export interface BladeLook {
  draw(layers: BattleLayers, frame: EntityFrame, slots: readonly number[]): void
  // Runs every frame, even with nothing ended, so a look can drain its per-tick state.
  ended?(frame: EntityFrame, sightings: readonly BladeSighting[]): void
}

export interface ShotLook {
  draw(layers: BattleLayers, frame: EntityFrame, slot: number): void
}

export type FrameLook = (layers: BattleLayers, frame: EntityFrame) => void

export const FIELD_LOOKS: Partial<Record<SkillId, FieldLook>> = { ...HUYEN_LOI_FIELDS, ...LIET_HOA_FIELDS }

export const BLADE_LOOKS: Partial<Record<SkillId, BladeLook>> = { ...HUYEN_LOI_BLADES, ...LIET_HOA_BLADES }

export const SHOT_LOOKS: Partial<Record<SkillId, ShotLook>> = { ...LIET_HOA_SHOTS }

export const FRAME_LOOKS: Partial<Record<SkillId, FrameLook>> = { ...LIET_HOA_FRAMES }

const SKILL_LOOKS: Partial<Record<SkillId, SkillLook>> = { ...HUYEN_LOI_LOOKS, ...LIET_HOA_LOOKS }

const FLARE_WIDTH = 96

const boltFlare = (windup: number): Clip =>
  ({ ...sized(BOOKS.cast, FLARE_WIDTH), at: onHip, life: windup, follow: true, extra: true })

function restrained(clips: Clip[], context: EffectContext): Clip[] {
  if (!isCalmContext(context)) return clips
  const undelayed = clips.filter(({ delay }) => !delay)
  return undelayed
    .filter(({ book }) => book.key === undelayed[0]!.book.key)
    .map((clip) => ({ ...clip, glow: 0, life: Math.min(clip.life, CALM_LIFE_MS / 1000) }))
}

export function windupClips(skillId: SkillId, context: EffectContext): Clip[] {
  const look = SKILL_LOOKS[skillId]
  const windup = skillWindupSeconds(skillId)
  if (!look || windup === undefined) return []
  return restrained([(look.flare ?? boltFlare)(windup)], context)
}

export const landedClips: SkillClips = (skillId, area, context) => {
  const landed = SKILL_LOOKS[skillId]?.landed
  if (!landed) return []
  return restrained(landed(area, recordOf(context.memory, context.build, skillId), context), context)
}

export function damagedClips(event: DamageEvent, context: EffectContext): Clip[] {
  const skillId = event.skillId
  return restrained((skillId && SKILL_LOOKS[skillId]?.damaged?.(event, context)) || [], context)
}

export function contactClips(event: ContactEvent, context: EffectContext): Clip[] {
  return restrained(SKILL_LOOKS[event.skillId]?.contact?.(event, context) ?? [], context)
}

export function killedClips(event: KillEvent, context: EffectContext): Clip[] {
  rememberAt(context.memory.deaths, context.world.tick, event)
  return restrained(Object.values(SKILL_LOOKS).flatMap((look) => look.killed?.(event, context) ?? []), context)
}

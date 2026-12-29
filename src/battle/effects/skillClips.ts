import { BOOKS } from '../../art/effects/flipbook.ts'
import { HERO_HEIGHT_SU, HIP_ABOVE_FEET } from '../../art/figures/hero.ts'
import type { Point } from '../../art/point.ts'
import type { SimEvent } from '../../contracts/simEvents.ts'
import type { SkillId, SkillVariantId } from '../../contracts/skills.ts'
import { toStage, type GroundPoint } from '../../shell/groundProjection.ts'
import type { SheetName } from '../../art/effects/vfxSheets.ts'
import { sized, type Clip } from './clips.ts'
import { asEffects, type EffectContext, type GroundArea } from './effectTypes.ts'
import { sheetClip, type SheetCue } from './sheetClips.ts'
import type { EntityFrame } from './skillEntities.ts'
import type { CastRecord, FieldSighting, HitPoint } from './skillMemory.ts'
import { skillDelivery, skillExplosionRadiusSu } from './skillVfxCatalog.ts'

export type DamageEvent = Extract<SimEvent, { type: 'enemyDamaged' }>
export type KillEvent = Extract<SimEvent, { type: 'enemyKilled' }>
export type ContactEvent = Extract<SimEvent, { type: 'skillContact' }>
export type SkillClips = (skillId: SkillId, area: GroundArea, context: EffectContext) => Clip[]

export interface SkillLook {
  flare?(windupSeconds: number): Clip
  landed?(area: GroundArea, record: CastRecord, context: EffectContext): Clip[]
  damaged?(event: DamageEvent, context: EffectContext): Clip[]
  killed?(event: KillEvent, context: EffectContext): Clip[]
  contact?(event: ContactEvent, context: EffectContext): Clip[]
}

export type ClipArt = (at: Point, size: number) => Clip

const HIT_WIDTH = 62
const HIT_SECONDS = 0.2
const EXPIRY_RATIO = 0.1
const BURST_WIDTH_PER_RADIUS = 2.4
const BURST_SECONDS = 0.24

export const onHip: Point = { x: 0, y: -HIP_ABOVE_FEET }

export const hipRise = (heightSu = HERO_HEIGHT_SU): number => (heightSu * HIP_ABOVE_FEET) / HERO_HEIGHT_SU

export function chestAt({ x, z, heightSu }: HitPoint): Point {
  const feet = toStage(x, z)
  return { x: feet.x, y: feet.y - hipRise(heightSu) }
}

export const struckFoe = ({ enemyUid, x, z }: DamageEvent, { world, memory }: EffectContext): HitPoint =>
  ({ x, z, heightSu: memory.foes.heightOf(world, enemyUid) })

export const foeAt = ({ x, z }: GroundPoint, { world, memory }: EffectContext): HitPoint =>
  ({ x, z, heightSu: memory.foes.heightAt(world, { x, z }) })

const boltBurst: ClipArt = (at, width) => ({ ...sized(BOOKS.burst, width), at, life: HIT_SECONDS, from: 0.5 })

const lightPillar: ClipArt = (at, width) =>
  ({ ...sized(BOOKS.pillar, width), at, life: HIT_SECONDS, glow: 0.35 })

export const burstHit = (point: HitPoint, size = HIT_WIDTH, delay = 0, art = boltBurst): Clip =>
  ({ ...art(chestAt(point), size), delay })

export const accentHit = (point: HitPoint, width?: number, delay?: number): Clip =>
  ({ ...burstHit(point, width, delay), extra: true })

export const novaRing = (
  { x, z }: GroundPoint,
  radius: number,
  options: Partial<Pick<SheetCue, 'lifeMs' | 'alpha' | 'fade'>> = {},
  sheet: SheetName = 'thunder/nova',
): Clip => sheetClip({ sheet, at: toStage(x, z), radius, ground: true, ...options })

export const pillar = (point: GroundPoint, size: number, seconds: number, art = lightPillar): Clip =>
  ({ ...art(toStage(point.x, point.z), size), life: seconds })

export function burstClips(
  skillId: SkillId,
  variant: SkillVariantId | null,
  at: Point,
  scale: number,
  calm: boolean,
): Clip[] {
  const radius = skillExplosionRadiusSu(skillId, variant)
  if (radius === undefined) return []
  const width = BURST_WIDTH_PER_RADIUS * radius * scale
  return [{ ...sized(BOOKS.burst, width), at, life: BURST_SECONDS, glow: calm ? 0 : undefined }]
}

export function burstExpired(frame: EntityFrame, sighting: FieldSighting): void {
  const { skillId, variant, x, z, radius, remainingRatio } = sighting
  if (remainingRatio >= EXPIRY_RATIO) return
  const delivery = skillDelivery(skillId, variant)
  if (delivery?.kind !== 'zone') return
  frame.play(asEffects(burstClips(skillId, variant, toStage(x, z), radius / delivery.radius, frame.calm)))
}

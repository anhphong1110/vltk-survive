import { BOOKS } from '../../art/effects/flipbook.ts'
import { HERO_HEIGHT_SU, HIP_ABOVE_FEET } from '../../art/figures/hero.ts'
import type { Point } from '../../art/point.ts'
import type { SimEvent } from '../../contracts/simEvents.ts'
import type { SkillId, SkillVariantId } from '../../contracts/skills.ts'
import { toStage, type GroundPoint } from '../../shell/groundProjection.ts'
import { sized, type Clip } from './clips.ts'
import { asEffects, type EffectContext, type GroundArea } from './effectTypes.ts'
import { sheetClip, type SheetCue } from './sheetClips.ts'
import type { EntityFrame } from './skillEntities.ts'
import type { CastRecord, FieldSighting, HitPoint } from './skillMemory.ts'
import { skillDelivery, skillExplosionRadiusSu } from './skillVfxCatalog.ts'

export type DamageEvent = Extract<SimEvent, { type: 'enemyDamaged' }>
export type KillEvent = Extract<SimEvent, { type: 'enemyKilled' }>
export type SkillClips = (skillId: SkillId, area: GroundArea, context: EffectContext) => Clip[]

export interface SkillLook {
  landed?(area: GroundArea, record: CastRecord, context: EffectContext): Clip[]
  damaged?(event: DamageEvent, context: EffectContext): Clip[]
  killed?(event: KillEvent, context: EffectContext): Clip[]
}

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

export const burstHit = (point: HitPoint, width = HIT_WIDTH, delay = 0): Clip => ({
  ...sized(BOOKS.burst, width), at: chestAt(point), life: HIT_SECONDS, from: 0.5, delay,
})

export const accentHit = (point: HitPoint, width?: number, delay?: number): Clip =>
  ({ ...burstHit(point, width, delay), extra: true })

export const novaRing = (
  { x, z }: GroundPoint,
  radius: number,
  options: Partial<Pick<SheetCue, 'lifeMs' | 'alpha'>> = {},
): Clip => sheetClip({ sheet: 'thunder/nova', at: toStage(x, z), radius, ground: true, ...options })

export const pillar = (point: GroundPoint, width: number, seconds: number): Clip => ({
  ...sized(BOOKS.pillar, width), at: toStage(point.x, point.z), life: seconds, glow: 0.35,
})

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

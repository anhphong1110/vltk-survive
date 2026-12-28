import { BOOKS } from '../../../art/effects/flipbook.ts'
import { HERO_HEIGHT_SU, HIP_ABOVE_FEET } from '../../../art/figures/hero.ts'
import type { Point } from '../../../art/point.ts'
import type { SimEvent } from '../../../contracts/simEvents.ts'
import { toStage, type GroundPoint } from '../../../shell/groundProjection.ts'
import { sized, type Clip } from '../clips.ts'
import type { EffectContext, GroundArea } from '../effectTypes.ts'
import { sheetClip, type SheetCue } from '../sheetClips.ts'
import type { CastRecord, HitPoint } from '../skillMemory.ts'

export type DamageEvent = Extract<SimEvent, { type: 'enemyDamaged' }>
export type KillEvent = Extract<SimEvent, { type: 'enemyKilled' }>

export interface SkillLook {
  landed?(area: GroundArea, record: CastRecord, context: EffectContext): Clip[]
  damaged?(event: DamageEvent, context: EffectContext): Clip[]
  killed?(event: KillEvent, context: EffectContext): Clip[]
}

const BOLT_REACH = 512 / 492
const BOLT_MAX_HEIGHT = 58
const BOLT_SECONDS = 0.16
const HIT_WIDTH = 62
const HIT_SECONDS = 0.2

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

export const thunderHit = (point: HitPoint, width = HIT_WIDTH, delay = 0): Clip => ({
  ...sized(BOOKS.burst, width), at: chestAt(point), life: HIT_SECONDS, from: 0.5, delay,
})

export const accentHit = (point: HitPoint, width?: number, delay?: number): Clip =>
  ({ ...thunderHit(point, width, delay), extra: true })

export function boltBetween(from: HitPoint, to: HitPoint, delay = 0): Clip[] {
  const start = chestAt(from)
  const end = chestAt(to)
  const length = Math.hypot(end.x - start.x, end.y - start.y)
  if (length < 1) return []
  return [{
    book: BOOKS.bolt,
    at: { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 },
    width: length * BOLT_REACH,
    height: Math.min(BOLT_MAX_HEIGHT, 30 + length * 0.2),
    angle: Math.atan2(end.y - start.y, end.x - start.x),
    life: BOLT_SECONDS,
    glow: 0.35,
    delay,
  }]
}

export const novaRing = (
  { x, z }: GroundPoint,
  radius: number,
  options: Partial<Pick<SheetCue, 'lifeMs' | 'alpha'>> = {},
): Clip => sheetClip({ sheet: 'thunder/nova', at: toStage(x, z), radius, ground: true, ...options })

export const pillar = (point: GroundPoint, width: number, seconds: number): Clip => ({
  ...sized(BOOKS.pillar, width), at: toStage(point.x, point.z), life: seconds, glow: 0.35,
})

export const slant = (point: GroundPoint, width: number, mirrored: boolean, seconds: number): Clip => ({
  ...sized(BOOKS.slant, width), at: toStage(point.x, point.z), life: seconds, flip: mirrored, glow: 0.35,
})

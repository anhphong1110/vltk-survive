import { BOOKS } from '../../../art/effects/flipbook.ts'
import { toStage, type GroundPoint } from '../../../shell/groundProjection.ts'
import { sized, type Clip } from '../clips.ts'
import { chestAt } from '../skillClips.ts'
import type { HitPoint } from '../skillMemory.ts'

const BOLT_REACH = 512 / 492
const BOLT_MAX_HEIGHT = 58
const BOLT_SECONDS = 0.16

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

export const slant = (point: GroundPoint, width: number, mirrored: boolean, seconds: number): Clip => ({
  ...sized(BOOKS.slant, width), at: toStage(point.x, point.z), life: seconds, flip: mirrored, glow: 0.35,
})

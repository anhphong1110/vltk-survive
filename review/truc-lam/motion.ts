import { MOTION_FRAMES, type Motion } from '../../src/art/figures/types'
import { ARENA, clamp, type Point } from '../../src/sim/arena'

export type Dir = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7

export const DIRS: readonly Dir[] = [0, 1, 2, 3, 4, 5, 6, 7]
export const MOTION_FPS: Record<Motion, number> = { idle: 5, run: 14, dash: 14, cast: 15, runCast: 14 }

const SECTOR = Math.PI / 4
const HYSTERESIS = (3 * Math.PI) / 180
const EDGE = 10
const EPSILON = 1e-6

export const angleOf = (dir: Dir) => dir * SECTOR

const nearest = (v: Point) => ((Math.round(Math.atan2(v.y, v.x) / SECTOR) + 8) % 8) as Dir
const isStill = (v: Point) => Math.hypot(v.x, v.y) < EPSILON

export function face(aim: Point, previous: Dir): Dir {
  if (isStill(aim)) return previous
  const turn = Math.atan2(aim.y, aim.x) - angleOf(previous)
  const shortest = Math.atan2(Math.sin(turn), Math.cos(turn))
  return Math.abs(shortest) <= SECTOR / 2 + HYSTERESIS ? previous : nearest(aim)
}

export function advance(p: Point, delta: Point): Point {
  return {
    x: clamp(p.x + delta.x, EDGE, ARENA.w - EDGE),
    y: clamp(p.y + delta.y, EDGE, ARENA.h - EDGE),
  }
}

export function stride(before: Point, after: Point, aim: Dir): Dir | null {
  const move = { x: after.x - before.x, y: after.y - before.y }
  return isStill(move) ? null : (((nearest(move) - aim + 8) % 8) as Dir)
}

export function frame(motion: Motion, seconds: number): number {
  const index = Math.floor(seconds * MOTION_FPS[motion] + EPSILON)
  const count = MOTION_FRAMES[motion]
  return motion === 'cast' ? Math.min(index, count - 1) : index % count
}

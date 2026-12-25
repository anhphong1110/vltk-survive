import { ARENA, clamp, type Point } from '../../src/sim/arena'

export * from '../../src/art/figures/motion'

const EDGE = 10

export function advance(p: Point, delta: Point): Point {
  return {
    x: clamp(p.x + delta.x, EDGE, ARENA.w - EDGE),
    y: clamp(p.y + delta.y, EDGE, ARENA.h - EDGE),
  }
}

import { inCone } from '../aim'
import type { Point } from '../arena'
import { queueBurst } from '../blasts'
import { newCast } from '../cast'
import { strikeEnemy } from '../combat'
import type { Enemy } from '../enemies'
import { neigongOf } from '../neigong'
import type { Target, World } from '../world'
import { announce, nearest, reach, type CastFn } from './shared'

export const castChain: CastFn = (world, owned, def, level) => {
  const hop = reach(world, level.radius)
  const bounces = def.tags.includes('nay') ? (neigongOf(world).extraBounces ?? 0) : 0
  const maxHits = level.count + bounces
  const visited = new Set<Enemy>()
  const points: Target[] = []
  let from: Point = world.hero
  let next: Enemy | undefined = inCone(world, hop)[0]
  while (next) {
    visited.add(next)
    from = { x: next.x, y: next.y }
    points.push({ ...from, kind: next.kind })
    next = visited.size < maxHits ? nearest(world, from, hop).find((enemy) => !visited.has(enemy)) : undefined
  }
  const missed = visited.size === 0
  announce(world, owned, hop, missed ? [ahead(world, hop)] : points)
  if (missed) return true
  const cast = newCast()
  for (const enemy of visited) strikeEnemy(world, enemy, { skill: owned, cast, damage: 0 })
  queueBurst(world, owned, cast, from.x, from.y)
  return true
}

function ahead({ hero }: World, distance: number): Point {
  return { x: hero.x + hero.aim.dir.x * distance, y: hero.y + hero.aim.dir.y * distance }
}

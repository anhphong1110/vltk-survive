import type { Point } from '../arena'
import { queueBurst } from '../blasts'
import { newCast } from '../cast'
import { strikeEnemy } from '../combat'
import type { Enemy } from '../enemies'
import { neigongOf } from '../neigong'
import { announce, nearest, reach, type CastFn } from './shared'

export const castChain: CastFn = (world, owned, def, level) => {
  const hop = reach(world, level.radius)
  const bounces = def.tags.includes('nay') ? (neigongOf(world).extraBounces ?? 0) : 0
  const visited = new Set<Enemy>()
  const points: Point[] = []
  let from: Point = world.hero
  while (visited.size < level.count + bounces) {
    const next = nearest(world, from, hop).find((enemy) => !visited.has(enemy))
    if (!next) break
    visited.add(next)
    from = { x: next.x, y: next.y }
    points.push(from)
  }
  if (visited.size === 0) return false
  announce(world, owned, hop, points)
  const cast = newCast()
  for (const enemy of visited) strikeEnemy(world, enemy, { skill: owned, cast, damage: 0 })
  queueBurst(world, owned, cast, from.x, from.y)
  return true
}

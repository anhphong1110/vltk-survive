import type { OwnedSkill } from '../../rules/build'
import { VARIANT_TUNING, returningHits } from '../../data/variants'
import { inCone } from '../aim'
import type { Point } from '../arena'
import { queueBurst } from '../blasts'
import { newCast } from '../cast'
import { strikeEnemy } from '../combat'
import type { Enemy } from '../enemies'
import { gearBounces } from '../gearEffects'
import { chargeChain } from '../manuals'
import { neigongOf } from '../neigong'
import { markEnemy, returningHop } from '../variants'
import type { Target, World } from '../world'
import { announce, nearest, reach, type CastFn } from './shared'

export const castChain: CastFn = (world, owned, def, level) => {
  const bounces = def.tags.includes('nay') ? (neigongOf(world).extraBounces ?? 0) + gearBounces(world) : 0
  const maxHits = level.count + bounces
  if (owned.variant === 'hoiLoi') return castReturningChain(world, owned, reach(world, level.radius), maxHits)
  const stretch = owned.variant === 'lienHoan' ? VARIANT_TUNING.lienHoan.hopScale : 1
  const hop = reach(world, level.radius) * stretch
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
  if (missed) {
    chargeChain(world, owned, undefined, 0)
    return true
  }
  const cast = newCast()
  const [first] = visited
  for (const enemy of visited) {
    const dealt = strikeEnemy(world, enemy, { skill: owned, cast, damage: 0 })
    if (owned.variant === 'loiAn') markEnemy(enemy)
    if (enemy === first) chargeChain(world, owned, first, dealt)
  }
  queueBurst(world, owned, cast, from.x, from.y)
  return true
}

function castReturningChain(world: World, owned: OwnedSkill, hop: number, bounces: number): boolean {
  const { repeatScale } = VARIANT_TUNING.hoiLoi
  const maxHits = returningHits(bounces)
  const cast = newCast()
  const visited = new Set<Enemy>()
  const points: Target[] = []
  let next: Enemy | undefined = inCone(world, hop)[0]
  while (next && points.length < maxHits) {
    const repeat = visited.has(next)
    visited.add(next)
    points.push({ x: next.x, y: next.y, kind: next.kind })
    const dealt = strikeEnemy(world, next, { skill: owned, cast, damage: 0, scale: repeat ? repeatScale : 1 })
    if (points.length === 1) chargeChain(world, owned, next, dealt)
    next = returningHop(world, next, hop, visited)
  }
  const last = points.at(-1)
  if (!last) chargeChain(world, owned, undefined, 0)
  announce(world, owned, hop, last ? points : [ahead(world, hop)])
  if (last) queueBurst(world, owned, cast, last.x, last.y)
  return true
}

function ahead({ hero }: World, distance: number): Point {
  return { x: hero.x + hero.aim.dir.x * distance, y: hero.y + hero.aim.dir.y * distance }
}

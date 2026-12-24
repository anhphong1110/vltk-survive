import { isBoss } from '../../data/bosses'
import { STEP, type Point } from '../arena'
import { spawnArea, type Area } from '../areas'
import { newCast } from '../cast'
import type { World } from '../world'
import { announce, nearest, reach, spreadCentres, type CastFn } from './shared'

const TARGET_REACH = 220
const PULL_SPEED = 110
const INTERVAL = 0.5

export const castPull: CastFn = (world, owned, _def, level) => {
  const targets = nearest(world, world.hero, reach(world, TARGET_REACH))
  const centres: Point[] = spreadCentres(targets, level.count, level.radius)
  if (centres.length === 0) return false
  announce(world, owned, level.radius, centres)
  const cast = newCast()
  for (const { x, y } of centres) {
    spawnArea(world, {
      owner: 'hero',
      x,
      y,
      radius: level.radius,
      damage: 0,
      skill: owned,
      cast,
      remaining: level.duration,
      interval: INTERVAL,
      pull: true,
      bursts: true,
    })
  }
  return true
}

export function dragInward(world: World, area: Area): void {
  for (const enemy of world.grid.inCircle(area.x, area.y, area.radius)) {
    const distance = Math.hypot(area.x - enemy.x, area.y - enemy.y)
    if (distance === 0 || isBoss(enemy.kind)) continue
    const travel = Math.min(PULL_SPEED * STEP, distance) / distance
    enemy.x += (area.x - enemy.x) * travel
    enemy.y += (area.y - enemy.y) * travel
  }
}

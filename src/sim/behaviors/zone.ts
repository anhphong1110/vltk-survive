import type { Point } from '../arena'
import { spawnArea } from '../areas'
import { newCast } from '../cast'
import { announce, nearest, reach, spreadCentres, type CastFn } from './shared'

const TARGET_REACH = 220
const INTERVAL = 0.5
const UNDERFOOT = ['hoaLo', 'tamDiem']

export const castZone: CastFn = (world, owned, def, level) => {
  const underfoot = UNDERFOOT.includes(def.id)
  const radius = def.id === 'tamDiem' ? reach(world, level.radius) : level.radius
  const centres: Point[] = underfoot
    ? [world.hero]
    : spreadCentres(nearest(world, world.hero, reach(world, TARGET_REACH)), level.count, radius)
  if (centres.length === 0) return false
  announce(world, owned, radius, centres)
  const cast = newCast()
  for (const { x, y } of centres) {
    spawnArea(world, {
      owner: 'hero',
      x,
      y,
      radius,
      damage: 0,
      skill: owned,
      cast,
      remaining: level.duration,
      interval: INTERVAL,
      follow: def.id === 'tamDiem',
      bursts: true,
    })
  }
  return true
}

import { newCast } from '../cast'
import { announce, type CastFn } from './shared'

export const castGuard: CastFn = (world, owned, _def, level) => {
  world.guards = world.guards.filter((guard) => guard.skill !== owned)
  world.guards.push({ skill: owned, cast: newCast(), charges: level.count, remaining: level.duration })
  announce(world, owned, level.radius, [world.hero])
  return true
}

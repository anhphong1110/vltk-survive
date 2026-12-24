import { queueBurst } from '../blasts'
import { newCast } from '../cast'
import { hasEffect } from '../combat'
import { spawnShot, type Shot } from '../shots'
import type { World } from '../world'
import { aim } from './projectile'
import { announce, nearest, reach, type CastFn } from './shared'

const DISTANCE = 180

export const castBoomerang: CastFn = (world, owned, _def, level) => {
  const distance = reach(world, DISTANCE)
  const targets = nearest(world, world.hero, distance)
  if (targets.length === 0) return false
  const { x, y } = world.hero
  const speed = distance / (level.duration / 2)
  announce(world, owned, distance, targets.slice(0, level.count))
  const cast = newCast()
  for (let index = 0; index < level.count; index++) {
    const angle = aim(world, targets, index)
    spawnShot(world, {
      owner: 'hero',
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: level.radius,
      damage: 0,
      skill: owned,
      cast,
      remaining: level.duration,
      pierce: hasEffect(owned, 'pierce') ? Number.POSITIVE_INFINITY : 0,
      motion: 'boomerang',
      turnAt: level.duration / 2,
    })
  }
  return true
}

export function steerBoomerang(world: World, shot: Shot): void {
  if (shot.remaining > shot.turnAt) return
  if (!shot.returning) turnBack(world, shot)
  shot.vx = (world.hero.x - shot.x) / shot.remaining
  shot.vy = (world.hero.y - shot.y) / shot.remaining
}

function turnBack(world: World, shot: Shot): void {
  shot.returning = true
  shot.hitIds.length = 0
  if (shot.pierce !== Number.POSITIVE_INFINITY) shot.pierce = 0
  if (shot.skill) queueBurst(world, shot.skill, shot.cast, shot.x, shot.y)
}

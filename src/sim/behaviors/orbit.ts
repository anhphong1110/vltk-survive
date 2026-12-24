import type { OwnedSkill } from '../../rules/build'
import { STEP, countdown } from '../arena'
import { queueBurst } from '../blasts'
import { newCast, type Cast } from '../cast'
import { strikeEnemy } from '../combat'
import type { Enemy } from '../enemies'
import type { World } from '../world'
import { announce, reach, type CastFn } from './shared'

export interface Orbit {
  skill: OwnedSkill
  cast: Cast
  count: number
  radius: number
  angle: number
  remaining: number
  hitIds: Set<number>
  burstReady: boolean
}

const TURN_SPEED = 4
const BLADE_HALF_ARC = 0.35

export const castOrbit: CastFn = (world, owned, _def, level) => {
  const radius = reach(world, level.radius)
  const current = world.orbits.find((orbit) => orbit.skill === owned)
  const fresh = { cast: newCast(), count: level.count, radius, remaining: level.duration, hitIds: new Set<number>(), burstReady: true }
  if (current) Object.assign(current, fresh)
  else world.orbits.push({ skill: owned, angle: 0, ...fresh })
  announce(world, owned, radius, [world.hero])
  return true
}

export function stepOrbits(world: World): void {
  for (const orbit of world.orbits) {
    orbit.angle = (orbit.angle + TURN_SPEED * STEP) % (Math.PI * 2)
    sweep(world, orbit)
    orbit.remaining = countdown(orbit.remaining)
  }
  world.orbits = world.orbits.filter((orbit) => orbit.remaining > 0)
}

function sweep(world: World, orbit: Orbit): void {
  const { x, y } = world.hero
  for (const enemy of world.grid.inCircle(x, y, orbit.radius)) {
    if (orbit.hitIds.has(enemy.id) || !underBlade(world, orbit, enemy)) continue
    orbit.hitIds.add(enemy.id)
    if (orbit.burstReady) queueBurst(world, orbit.skill, orbit.cast, enemy.x, enemy.y)
    orbit.burstReady = false
    strikeEnemy(world, enemy, { skill: orbit.skill, cast: orbit.cast, damage: 0 })
  }
}

function underBlade({ hero }: World, orbit: Orbit, enemy: Enemy): boolean {
  const spacing = (Math.PI * 2) / orbit.count
  const bearing = Math.atan2(enemy.y - hero.y, enemy.x - hero.x)
  const gap = (((bearing - orbit.angle) % spacing) + spacing) % spacing
  return Math.min(gap, spacing - gap) <= BLADE_HALF_ARC
}

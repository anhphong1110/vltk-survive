import type { RingStyle } from '../../data/bosses'
import { attackerOf } from '../attacker'
import type { Enemy } from '../enemies'
import { spawnShot } from '../shots'
import type { World } from '../world'

export function fireRing(world: World, source: Enemy, style: RingStyle): void {
  const { slots, missing, speed, radius, damage, duration, aimSpread } = style
  const toHero = Math.atan2(world.hero.y - source.y, world.hero.x - source.x)
  const gapAt = toHero + (world.rng.next() * 2 - 1) * aimSpread
  const step = (Math.PI * 2) / slots
  const firstAngle = gapAt + ((missing + 1) / 2) * step
  for (let slot = 0; slot < slots - missing; slot++) {
    const angle = firstAngle + slot * step
    spawnShot(world, {
      owner: 'enemy',
      x: source.x,
      y: source.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius,
      damage,
      remaining: duration,
      attacker: attackerOf(source),
    })
  }
}

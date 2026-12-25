import { DEN_HONG_CHAM } from '../data/relics'
import type { Enemy } from './enemies'
import { spawnShot } from './shots'
import type { World } from './world'

export function onPrimaryKill(world: World, enemy: Enemy): void {
  if (!world.relics.includes('denHongCham') || world.rng.next() >= DEN_HONG_CHAM.chance) return
  const { needles, speed, radius, duration, share } = DEN_HONG_CHAM
  for (let index = 0; index < needles; index++) {
    const angle = (index / needles) * Math.PI * 2
    spawnShot(world, {
      owner: 'hero',
      x: enemy.x,
      y: enemy.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius,
      damage: enemy.lastHit * share,
      raw: true,
      // The renderer only draws hero shots that carry a skill.
      skill: world.skills[0] ?? null,
      remaining: duration,
    })
  }
}

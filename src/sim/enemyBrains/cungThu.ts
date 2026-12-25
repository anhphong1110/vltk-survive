import { ARCHER } from '../../data/enemies'
import { attackerOf } from '../attacker'
import { countdown } from '../arena'
import type { Enemy } from '../enemies'
import { spawnShot } from '../shots'
import type { World } from '../world'
import { keepDistance } from './movement'

export function cungThu(world: World, enemy: Enemy): void {
  const distance = keepDistance(world, enemy, ARCHER.nearest, ARCHER.farthest)
  enemy.attackIn = countdown(enemy.attackIn)
  if (enemy.attackIn > 0 || distance > ARCHER.range) return
  enemy.attackIn = ARCHER.interval
  shoot(world, enemy)
}

function shoot(world: World, enemy: Enemy): void {
  const angle = Math.atan2(world.hero.y - enemy.y, world.hero.x - enemy.x)
  spawnShot(world, {
    owner: 'enemy',
    x: enemy.x,
    y: enemy.y,
    vx: Math.cos(angle) * ARCHER.shotSpeed,
    vy: Math.sin(angle) * ARCHER.shotSpeed,
    radius: ARCHER.shotRadius,
    damage: ARCHER.shotDamage,
    remaining: ARCHER.shotDuration,
    attacker: attackerOf(enemy),
  })
}

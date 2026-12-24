import { LANTERN } from '../../data/enemies'
import { attackerOf } from '../attacker'
import { countdown } from '../arena'
import type { Enemy } from '../enemies'
import { spawnShot } from '../shots'
import type { World } from '../world'
import { approach, retreat } from './movement'

export function denLongMa(world: World, enemy: Enemy): void {
  const { hero } = world
  const distance = Math.hypot(hero.x - enemy.x, hero.y - enemy.y)
  if (distance < LANTERN.nearest) retreat(enemy, hero)
  else approach(enemy, hero, LANTERN.farthest)
  enemy.attackIn = countdown(enemy.attackIn)
  if (enemy.attackIn > 0 || distance > LANTERN.range) return
  enemy.attackIn = LANTERN.interval
  shoot(world, enemy)
}

function shoot(world: World, enemy: Enemy): void {
  const angle = Math.atan2(world.hero.y - enemy.y, world.hero.x - enemy.x)
  spawnShot(world, {
    owner: 'enemy',
    x: enemy.x,
    y: enemy.y,
    vx: Math.cos(angle) * LANTERN.shotSpeed,
    vy: Math.sin(angle) * LANTERN.shotSpeed,
    radius: LANTERN.shotRadius,
    damage: LANTERN.shotDamage,
    remaining: LANTERN.shotDuration,
    attacker: attackerOf(enemy),
  })
}

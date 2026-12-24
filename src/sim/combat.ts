import type { OwnedSkill } from '../rules/build'
import { damageTaken, hitDamage } from '../rules/damage'
import { dropCoins } from './coins'
import type { Enemy } from './enemies'
import { isDashing } from './hero'
import type { World } from './world'

export function strikeEnemy(world: World, enemy: Enemy, source: { skill: OwnedSkill | null; damage: number }): void {
  if (!source.skill) return damageEnemy(world, enemy, source.damage, false)
  const context = {
    distance: Math.hypot(enemy.x - world.hero.x, enemy.y - world.hero.y),
    targetElement: enemy.element,
    targetSlowed: enemy.slowTime > 0,
  }
  const { amount, crit } = hitDamage(source.skill, world.build, context, world.rng)
  damageEnemy(world, enemy, amount, crit)
}

export function damageEnemy(world: World, enemy: Enemy, amount: number, crit: boolean): void {
  if (enemy.dead) return
  const { x, y, kind, element } = enemy
  enemy.hp -= amount
  world.events.push({ type: 'enemyHit', x, y, amount, crit })
  if (enemy.hp > 0) return
  enemy.dead = true
  dropCoins(world, x, y, enemy.coins)
  world.events.push({ type: 'enemyDeath', x, y, kind, element })
}

export function damageHero(world: World, raw: number, _source: Enemy | null): void {
  const { hero } = world
  if (world.status !== 'fighting' || isDashing(hero)) return
  const amount = damageTaken(raw, world.build.stats.armor)
  hero.hp = Math.max(0, hero.hp - amount)
  world.events.push({ type: 'heroHit', x: hero.x, y: hero.y, amount })
  if (hero.hp === 0) world.status = 'dead'
}

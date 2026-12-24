import { ENEMIES, type EnemyKind } from '../data/enemies'
import { ELEMENTS, type Element } from '../data/types'
import { waveDef } from '../data/waves'
import { STEP, circlesTouch, countdown, type Point } from './arena'
import { damageHero } from './combat'
import { isDashing } from './hero'
import type { World } from './world'

export type { EnemyKind }

export interface Enemy extends Point {
  id: number
  kind: EnemyKind
  element: Element
  radius: number
  hp: number
  maxHp: number
  speed: number
  damage: number
  coins: number
  contactCooldown: number
  burnTime: number
  burnDamage: number
  poisonTime: number
  poisonStacks: number
  slowTime: number
  slowFactor: number
  poisonDamage: number
  dotPending: number
  dotClock: number
  dotLeech: number
  lastHit: number
  dead: boolean
}

export const MAX_ENEMIES = 300
const CONTACT_INTERVAL = 0.5

export function spawnEnemy(world: World, kind: EnemyKind, x: number, y: number): Enemy {
  const def = ENEMIES[kind]
  const hp = def.hp * waveDef(world.wave).hpScale
  const enemy = world.pools.enemies.take({
    id: ++world.lastEnemyId,
    kind,
    element: world.rng.pick(ELEMENTS),
    x,
    y,
    radius: def.radius,
    hp,
    maxHp: hp,
    speed: def.speed,
    damage: def.damage,
    coins: def.coins,
    contactCooldown: 0,
    burnTime: 0,
    burnDamage: 0,
    poisonTime: 0,
    poisonStacks: 0,
    slowTime: 0,
    slowFactor: 1,
    poisonDamage: 0,
    dotPending: 0,
    dotClock: 0,
    dotLeech: 0,
    lastHit: 0,
    dead: false,
  })
  world.enemies.push(enemy)
  return enemy
}

export function stepEnemies(world: World): void {
  for (const enemy of world.enemies) {
    if (enemy.dead) continue
    chase(enemy, world.hero)
    enemy.contactCooldown = countdown(enemy.contactCooldown)
    touchHero(world, enemy)
  }
}

function chase(enemy: Enemy, target: Point & { radius: number }): void {
  const distance = Math.hypot(target.x - enemy.x, target.y - enemy.y)
  if (distance <= target.radius) return
  const travel = Math.min(enemy.speed * enemy.slowFactor * STEP, distance - target.radius) / distance
  enemy.x += (target.x - enemy.x) * travel
  enemy.y += (target.y - enemy.y) * travel
}

function touchHero(world: World, enemy: Enemy): void {
  if (enemy.contactCooldown > 0 || isDashing(world.hero) || !circlesTouch(enemy, world.hero)) return
  enemy.contactCooldown = CONTACT_INTERVAL
  damageHero(world, enemy.damage, enemy)
}

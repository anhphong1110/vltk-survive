import { ENEMIES, type EnemyKind } from '../data/enemies'
import { ELEMENTS, type Element } from '../data/types'
import { waveDef } from '../data/waves'
import { circlesTouch, countdown, type Point } from './arena'
import { damageHero } from './combat'
import { AURAS, BRAINS } from './enemyBrains'
import type { Charge } from './enemyBrains/suTuDa'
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
  haste: number
  attackIn: number
  charge: Charge | null
}

export const MAX_ENEMIES = 300
export const CONTACT_INTERVAL = 0.5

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
    haste: 1,
    attackIn: 0,
    charge: null,
  })
  world.enemies.push(enemy)
  return enemy
}

export function stepEnemies(world: World): void {
  applyAuras(world)
  for (const enemy of world.enemies) {
    if (enemy.dead) continue
    BRAINS[enemy.kind](world, enemy)
    enemy.contactCooldown = countdown(enemy.contactCooldown)
    touchHero(world, enemy)
  }
}

function applyAuras(world: World): void {
  for (const enemy of world.enemies) enemy.haste = 1
  for (const enemy of world.enemies) {
    if (!enemy.dead) AURAS[enemy.kind]?.(world, enemy)
  }
}

function touchHero(world: World, enemy: Enemy): void {
  if (enemy.contactCooldown > 0 || isDashing(world.hero) || !circlesTouch(enemy, world.hero)) return
  enemy.contactCooldown = CONTACT_INTERVAL
  damageHero(world, enemy.damage, enemy)
}

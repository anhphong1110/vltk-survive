import { BOSS_RULES, isBoss } from '../data/bosses'
import { ENEMIES, type EnemyKind } from '../data/enemies'
import { ELEMENTS, type Element } from '../data/types'
import { waveDef, type BossId } from '../data/waves'
import { circlesTouch, countdown, type Point } from './arena'
import { BOSSES } from './bosses'
import { damageHero } from './combat'
import { AURAS, BRAINS } from './enemyBrains'
import type { Charge } from './enemyBrains/suTuDa'
import { isDashing } from './hero'
import type { World } from './world'

export type { EnemyKind }

export type ActorKind = EnemyKind | BossId

export interface Enemy extends Point {
  id: number
  kind: ActorKind
  element: Element
  radius: number
  hp: number
  maxHp: number
  speed: number
  damage: number
  coins: number
  exp: number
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
  summonerId: number
  rank: number
  casts: number
  markTime: number
}

const MAX_ENEMIES = 300
export const CONTACT_INTERVAL = 0.5

type Body = Pick<Enemy, 'hp' | 'radius' | 'speed' | 'damage' | 'coins' | 'exp'>

export function hasRoom(world: World): boolean {
  return world.enemies.length < MAX_ENEMIES
}

export function spawnEnemy(world: World, kind: EnemyKind, x: number, y: number): Enemy | null {
  if (!hasRoom(world)) return null
  const def = ENEMIES[kind]
  return addEnemy(world, kind, x, y, { ...def, hp: def.hp * waveDef(world.wave).hpScale })
}

export function spawnBoss(world: World, id: BossId, x: number, y: number): Enemy {
  const boss = addEnemy(world, id, x, y, BOSSES[id])
  boss.attackIn = BOSS_RULES.openingDelay
  return boss
}

function addEnemy(world: World, kind: ActorKind, x: number, y: number, body: Body): Enemy {
  const { hp, radius, speed, damage, coins, exp } = body
  const enemy = world.pools.enemies.take({
    id: ++world.lastEnemyId,
    kind,
    element: world.rng.pick(ELEMENTS),
    x,
    y,
    radius,
    hp,
    maxHp: hp,
    speed,
    damage,
    coins,
    exp,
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
    summonerId: 0,
    rank: 0,
    casts: 0,
    markTime: 0,
  })
  world.enemies.push(enemy)
  return enemy
}

export function stepEnemies(world: World): void {
  applyAuras(world)
  for (const enemy of world.enemies) {
    if (enemy.dead) continue
    const brain = isBoss(enemy.kind) ? BOSSES[enemy.kind].brain : BRAINS[enemy.kind]
    brain(world, enemy)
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

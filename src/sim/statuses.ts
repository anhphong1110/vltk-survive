import { BOSS_RULES, isBoss } from '../data/bosses'
import { STEP, countdown } from './arena'
import { damageEnemy, healHero } from './combat'
import type { Enemy } from './enemies'
import type { World } from './world'

export type Status = 'burn' | 'poison' | 'slow'

export const SLOW_POWER = 0.4
export const MAX_POISON_STACKS = 5
const BURN_PER_SECOND = 0.2
const BURN_DURATION = 3
const POISON_PER_SECOND = 0.1
const POISON_DURATION = 3
const SLOW_DURATION = 2
const DOT_INTERVAL = 0.5

export function applyStatus(enemy: Enemy, status: Status, power: number, maxStacks = MAX_POISON_STACKS): void {
  if (status === 'burn') {
    enemy.burnDamage = Math.max(enemy.burnDamage, power * BURN_PER_SECOND)
    enemy.burnTime = BURN_DURATION
  } else if (status === 'poison') {
    enemy.poisonDamage = Math.max(enemy.poisonDamage, power * POISON_PER_SECOND)
    enemy.poisonStacks = Math.min(enemy.poisonStacks + 1, maxStacks)
    enemy.poisonTime = POISON_DURATION
  } else slow(enemy, isBoss(enemy.kind) ? Math.min(power, BOSS_RULES.maxSlow) : power)
}

function slow(enemy: Enemy, power: number): void {
  if (enemy.slowTime > 0 && 1 - power > enemy.slowFactor) return
  enemy.slowFactor = 1 - power
  enemy.slowTime = SLOW_DURATION
}

export function stepStatuses(world: World): void {
  for (const enemy of world.enemies) {
    if (enemy.dead) continue
    stepSlow(enemy)
    enemy.markTime = countdown(enemy.markTime)
    stepDamageOverTime(world, enemy)
  }
}

function stepSlow(enemy: Enemy): void {
  if (enemy.slowTime === 0) enemy.slowFactor = 1
  enemy.slowTime = countdown(enemy.slowTime)
}

function stepDamageOverTime(world: World, enemy: Enemy): void {
  if (enemy.burnTime === 0 && enemy.poisonTime === 0) return
  if (enemy.burnTime > 0) enemy.dotPending += enemy.burnDamage * STEP
  if (enemy.poisonTime > 0) enemy.dotPending += enemy.poisonDamage * enemy.poisonStacks * STEP
  enemy.dotClock = countdown(enemy.dotClock || DOT_INTERVAL)
  const lastStep = countdown(enemy.burnTime) === 0 && countdown(enemy.poisonTime) === 0
  if (enemy.dotClock === 0 || lastStep) flush(world, enemy)
  enemy.burnTime = countdown(enemy.burnTime)
  enemy.poisonTime = countdown(enemy.poisonTime)
  if (enemy.burnTime === 0) enemy.burnDamage = 0
  if (enemy.poisonTime === 0) {
    enemy.poisonStacks = 0
    enemy.poisonDamage = 0
  }
}

function flush(world: World, enemy: Enemy): void {
  const amount = enemy.dotPending
  enemy.dotPending = 0
  enemy.dotClock = 0
  healHero(world, Math.min(amount, enemy.hp) * enemy.dotLeech)
  damageEnemy(world, enemy, amount, false)
}

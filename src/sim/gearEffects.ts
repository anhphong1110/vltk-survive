import { GEAR_EFFECT_TUNING, type GearEffectId } from '../data/gearSets'
import { skillById } from '../data/skills'
import type { OwnedSkill } from '../rules/build'
import { STEP } from './arena'
import { nearest } from './behaviors/shared'
import { damageEnemy } from './combat'
import type { Enemy } from './enemies'
import type { PrimaryHit } from './manuals'
import { shieldCapacity } from './shield'
import { applyStatus } from './statuses'
import type { World } from './world'

export interface GearState {
  boltReadyAt: number
  quakeReadyAt: number
  quakePending: boolean
  stormClock: number
  shieldClock: number
}

export const createGearState = (): GearState =>
  ({ boltReadyAt: 0, quakeReadyAt: 0, quakePending: false, stormClock: 0, shieldClock: 0 })

const has = (world: World, effect: GearEffectId) => world.build.gear.effects.includes(effect)

const isElectric = ({ skillId }: OwnedSkill) => skillById(skillId).sect === 'huyenLoi'

const electricScale = (world: World) => (has(world, 'dienManh') ? 1 + GEAR_EFFECT_TUNING.dienManh.bonus : 1)

const statScale = (world: World) => world.build.stats.damage / 100

export function gearDamageScale(world: World, skill: OwnedSkill): number {
  return isElectric(skill) ? electricScale(world) : 1
}

export function gearBounces(world: World): number {
  return has(world, 'sietNay') ? GEAR_EFFECT_TUNING.sietNay.bounces : 0
}

export function triggerGear(world: World, enemy: Enemy, { skill, amount, crit }: PrimaryHit): void {
  if (!crit || !has(world, 'loiKich') || world.time < world.gear.boltReadyAt) return
  const { share, cooldown, reach } = GEAR_EFFECT_TUNING.loiKich
  const target = enemy.dead ? nearest(world, enemy, reach).find((other) => !other.dead) : enemy
  if (!target) return
  world.gear.boltReadyAt = world.time + cooldown
  const electrified = isElectric(skill) ? 1 : electricScale(world)
  skyBolt(world, target, amount * share * electrified)
}

export function gearHurt(world: World, hurt: number, source: Enemy | null): void {
  if (source && has(world, 'phanChan')) zap(world, source, hurt * GEAR_EFFECT_TUNING.phanChan.share)
  const { gear } = world
  if (!has(world, 'tranThe') || world.time < gear.quakeReadyAt) return
  gear.quakeReadyAt = world.time + GEAR_EFFECT_TUNING.tranThe.cooldown
  gear.quakePending = true
}

export function stepGear(world: World): void {
  stepStorm(world)
  stepShellShield(world)
  if (world.gear.quakePending) quake(world)
}

function zap(world: World, enemy: Enemy, amount: number): void {
  enemy.lastHit = amount
  damageEnemy(world, enemy, amount, false)
}

function skyBolt(world: World, enemy: Enemy, amount: number): void {
  world.events.push({ type: 'skyBolt', x: enemy.x, y: enemy.y, kind: enemy.kind })
  zap(world, enemy, amount)
}

function stepStorm(world: World): void {
  if (!has(world, 'giangThe')) return
  const { every, targets, damage, reach } = GEAR_EFFECT_TUNING.giangThe
  world.gear.stormClock += STEP
  if (world.gear.stormClock < every - STEP / 2) return
  const struck = nearest(world, world.hero, reach).filter((enemy) => !enemy.dead).slice(0, targets)
  if (struck.length === 0) return
  world.gear.stormClock = 0
  for (const enemy of struck) skyBolt(world, enemy, damage * statScale(world) * electricScale(world))
}

function stepShellShield(world: World): void {
  if (!has(world, 'khienDa')) return
  const { every, share } = GEAR_EFFECT_TUNING.khienDa
  world.gear.shieldClock += STEP
  if (world.gear.shieldClock < every - STEP / 2) return
  world.gear.shieldClock = 0
  const { hero } = world
  const bonus = hero.maxHp * share
  hero.shield = Math.min(hero.shield + bonus, shieldCapacity(world) + bonus)
}

function quake(world: World): void {
  world.gear.quakePending = false
  const { radius, damage, slow } = GEAR_EFFECT_TUNING.tranThe
  const { x, y } = world.hero
  world.events.push({ type: 'explosion', x, y, radius, skillId: null, level: 1, hostile: false })
  for (const enemy of world.grid.inCircle(x, y, radius)) {
    applyStatus(enemy, 'slow', slow)
    zap(world, enemy, damage * statScale(world))
  }
}

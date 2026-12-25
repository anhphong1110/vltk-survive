import { isBoss } from '../data/bosses'
import { skillById } from '../data/skills'
import type { Level3Effect, Tag } from '../data/types'
import { VARIANT_TUNING, level3EffectOf } from '../data/variants'
import type { OwnedSkill } from '../rules/build'
import { damageTaken, hitDamage } from '../rules/damage'
import { formOf } from '../rules/form'
import { ARENA, clamp } from './arena'
import { buffBonus } from './buffs'
import { isRepeat, type Cast } from './cast'
import { dropCoins } from './coins'
import type { Enemy } from './enemies'
import { DEATH_RATTLES } from './enemyBrains'
import { gearDamageScale, gearHurt, triggerGear } from './gearEffects'
import { blockWithGuard } from './guards'
import { isDashing, type Hero } from './hero'
import { triggerManuals } from './manuals'
import { neigongOf } from './neigong'
import { onPrimaryKill } from './relics'
import { absorbWithShield } from './shield'
import { SLOW_POWER, applyStatus, type Status } from './statuses'
import { damageScaleOf, detonateMark } from './variants'
import type { World } from './world'

export interface HitSource {
  skill: OwnedSkill | null
  damage: number
  scale?: number
  cast?: Cast | null
  burst?: boolean
  secondary?: boolean
  raw?: boolean
}

const KNOCKBACK_DISTANCE = 40
const BIND_POWER = 0.8
const BINDING_SKILLS = ['trienCan']
const PUSHING_SKILLS = ['noTrieu']
const LEECH_SHARE = 0.03
const STATUS_TAGS: readonly [Tag, Level3Effect, Status][] = [
  ['chay', 'burn', 'burn'],
  ['doc', 'poison', 'poison'],
  ['cham', 'slow', 'slow'],
]

export function hasEffect(skill: OwnedSkill, effect: Level3Effect): boolean {
  return formOf(skill.level) >= 3 && level3EffectOf(skill.skillId, skill.variant) === effect
}

export function strikeEnemy(world: World, enemy: Enemy, source: HitSource): number {
  if (enemy.dead) return 0
  const { skill } = source
  if (!skill || source.raw) {
    enemy.lastHit = source.damage
    damageEnemy(world, enemy, source.damage, false)
    return source.damage
  }
  const context = {
    distance: Math.hypot(enemy.x - world.hero.x, enemy.y - world.hero.y),
    targetElement: enemy.element,
    targetSlowed: enemy.slowTime > 0,
    damageBonus: buffBonus(world, 'damage'),
  }
  const hit = hitDamage(skill, world.build, context, world.rng)
  const amount = hit.amount * (source.scale ?? 1) * damageScaleOf(skill) * gearDamageScale(world, skill)
  const leech = source.burst ? heroLeech(world) : skillLeech(world, skill)
  if (!source.burst) afflict(world, enemy, skill, amount, leech)
  enemy.lastHit = amount
  healHero(world, Math.min(amount, enemy.hp) * leech)
  damageEnemy(world, enemy, amount, hit.crit)
  const push = pushDistance(skill, source.secondary)
  if (!enemy.dead && !source.burst && push > 0) knockback(world, enemy, source.cast, push)
  if (source.burst || source.secondary || isRepeat(skill)) return amount
  if (enemy.dead) onPrimaryKill(world, enemy)
  detonateMark(world, enemy, skill, source.cast)
  triggerManuals(world, enemy, { skill, amount, crit: hit.crit })
  triggerGear(world, enemy, { skill, amount, crit: hit.crit })
  return amount
}

function pushDistance(skill: OwnedSkill, secondary?: boolean): number {
  if (skill.variant === 'dayRa' && !secondary) return VARIANT_TUNING.dayRa.distance
  return PUSHING_SKILLS.includes(skill.skillId) || hasEffect(skill, 'knockback') ? KNOCKBACK_DISTANCE : 0
}

export function knockback(world: World, enemy: Enemy, cast?: Cast | null, push = KNOCKBACK_DISTANCE): void {
  if (isBoss(enemy.kind) || cast?.pushed.has(enemy.id)) return
  cast?.pushed.add(enemy.id)
  const dx = enemy.x - world.hero.x
  const dy = enemy.y - world.hero.y
  const distance = Math.hypot(dx, dy)
  const [ux, uy] = distance === 0 ? [world.hero.heading.x, world.hero.heading.y] : [dx / distance, dy / distance]
  enemy.x = clamp(enemy.x + ux * push, 0, ARENA.w)
  enemy.y = clamp(enemy.y + uy * push, 0, ARENA.h)
}

function afflict(world: World, enemy: Enemy, skill: OwnedSkill, amount: number, leech: number): void {
  const { tags } = skillById(skill.skillId)
  for (const [tag, effect, status] of STATUS_TAGS) {
    if (!tags.includes(tag) && !hasEffect(skill, effect)) continue
    const slowPower = BINDING_SKILLS.includes(skill.skillId) ? BIND_POWER : SLOW_POWER
    applyStatus(enemy, status, status === 'slow' ? slowPower : amount, neigongOf(world).maxPoisonStacks)
    if (status !== 'slow') enemy.dotLeech = leech
  }
}

function skillLeech(world: World, skill: OwnedSkill): number {
  const tagged = skillById(skill.skillId).tags.includes('hutMau') ? LEECH_SHARE : 0
  const added = hasEffect(skill, 'leech') ? LEECH_SHARE : 0
  return heroLeech(world) + (tagged + added) * leechMultiplier(world)
}

function heroLeech(world: World): number {
  return world.build.stats.leech * leechMultiplier(world)
}

export function leechMultiplier(world: World): number {
  return neigongOf(world).leechMultiplier ?? 1
}

export function healHero(world: World, amount: number): void {
  if (world.status !== 'fighting' || amount <= 0) return
  world.hero.hp = Math.max(world.hero.hp, Math.min(world.hero.maxHp, world.hero.hp + amount))
}

export function spendHealth(world: World, share: number): void {
  const { hero } = world
  hero.hp = Math.max(Math.min(hero.hp, 1), hero.hp - hero.maxHp * share)
}

export function damageEnemy(world: World, enemy: Enemy, amount: number, crit: boolean): void {
  if (enemy.dead) return
  const { x, y, kind, element } = enemy
  enemy.hp -= amount
  world.events.push({ type: 'enemyHit', x, y, amount, crit, kind })
  if (enemy.hp > 0) return
  enemy.dead = true
  world.kills += 1
  dropCoins(world, x, y, enemy.coins)
  world.expGained += enemy.exp
  world.events.push({ type: 'enemyDeath', x, y, kind, element })
  neigongOf(world).onEnemyDeath?.(world, enemy)
  DEATH_RATTLES[kind]?.(world, enemy)
}

const braceFactor = ({ braceTime }: Hero) => (braceTime > 0 ? 1 - VARIANT_TUNING.hoThe.guard : 1)

export function damageHero(world: World, raw: number, source: Enemy | null): void {
  const { hero } = world
  if (world.status !== 'fighting' || isDashing(hero)) return
  const hurt = damageTaken(raw, world.build.stats.armor, buffBonus(world, 'guard')) * braceFactor(hero)
  gearHurt(world, hurt, source)
  const amount = absorbWithShield(world, blockWithGuard(world, hurt, source))
  if (amount === 0) return
  hero.hp = Math.max(0, hero.hp - amount)
  world.events.push({ type: 'heroHit', x: hero.x, y: hero.y, amount })
  neigongOf(world).onHeroHurt?.(world, amount, source)
  if (hero.hp === 0) world.status = 'dead'
}

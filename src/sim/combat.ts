import { isBoss } from '../data/bosses'
import { skillById } from '../data/skills'
import type { Level3Effect, Tag } from '../data/types'
import type { OwnedSkill } from '../rules/build'
import { damageTaken, hitDamage } from '../rules/damage'
import { formOf } from '../rules/form'
import { ARENA, clamp } from './arena'
import { buffBonus } from './buffs'
import type { Cast } from './cast'
import { dropCoins } from './coins'
import type { Enemy } from './enemies'
import { DEATH_RATTLES } from './enemyBrains'
import { blockWithGuard } from './guards'
import { isDashing } from './hero'
import { neigongOf } from './neigong'
import { absorbWithShield } from './shield'
import { SLOW_POWER, applyStatus, type Status } from './statuses'
import type { World } from './world'

export interface HitSource {
  skill: OwnedSkill | null
  damage: number
  scale?: number
  cast?: Cast | null
  burst?: boolean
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
  return formOf(skill.level) >= 3 && skillById(skill.skillId).level3Effect === effect
}

export function strikeEnemy(world: World, enemy: Enemy, source: HitSource): void {
  if (enemy.dead) return
  const { skill } = source
  if (!skill) {
    enemy.lastHit = source.damage
    return damageEnemy(world, enemy, source.damage, false)
  }
  const context = {
    distance: Math.hypot(enemy.x - world.hero.x, enemy.y - world.hero.y),
    targetElement: enemy.element,
    targetSlowed: enemy.slowTime > 0,
    damageBonus: buffBonus(world, 'damage'),
  }
  const hit = hitDamage(skill, world.build, context, world.rng)
  const amount = hit.amount * (source.scale ?? 1)
  const leech = source.burst ? heroLeech(world) : skillLeech(world, skill)
  if (!source.burst) afflict(world, enemy, skill, amount, leech)
  enemy.lastHit = amount
  healHero(world, Math.min(amount, enemy.hp) * leech)
  damageEnemy(world, enemy, amount, hit.crit)
  if (!enemy.dead && !source.burst && pushes(skill)) knockback(world, enemy, source.cast)
}

function pushes(skill: OwnedSkill): boolean {
  return PUSHING_SKILLS.includes(skill.skillId) || hasEffect(skill, 'knockback')
}

export function knockback(world: World, enemy: Enemy, cast?: Cast | null): void {
  if (isBoss(enemy.kind) || cast?.pushed.has(enemy.id)) return
  cast?.pushed.add(enemy.id)
  const dx = enemy.x - world.hero.x
  const dy = enemy.y - world.hero.y
  const distance = Math.hypot(dx, dy)
  const [ux, uy] = distance === 0 ? [world.hero.heading.x, world.hero.heading.y] : [dx / distance, dy / distance]
  enemy.x = clamp(enemy.x + ux * KNOCKBACK_DISTANCE, 0, ARENA.w)
  enemy.y = clamp(enemy.y + uy * KNOCKBACK_DISTANCE, 0, ARENA.h)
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

export function damageHero(world: World, raw: number, source: Enemy | null): void {
  const { hero } = world
  if (world.status !== 'fighting' || isDashing(hero)) return
  const hurt = damageTaken(raw, world.build.stats.armor, buffBonus(world, 'guard'))
  const amount = absorbWithShield(world, blockWithGuard(world, hurt, source))
  if (amount === 0) return
  hero.hp = Math.max(0, hero.hp - amount)
  world.events.push({ type: 'heroHit', x: hero.x, y: hero.y, amount })
  neigongOf(world).onHeroHurt?.(world, amount, source)
  if (hero.hp === 0) world.status = 'dead'
}

import { skillById } from '../../data/skills'
import type { SkillLevel } from '../../data/types'
import type { OwnedSkill } from '../../rules/build'
import { STEP, circlesTouch, countdown, type Point } from '../arena'
import { queueBurst } from '../blasts'
import { newCast, type Cast } from '../cast'
import { hasEffect, healHero, leechMultiplier, strikeEnemy } from '../combat'
import type { Enemy } from '../enemies'
import { neigongOf } from '../neigong'
import { SLOW_POWER, applyStatus } from '../statuses'
import type { World } from '../world'
import { announce, castInterval, nearest, reach, type CastFn } from './shared'

export interface Summon extends Point {
  skill: OwnedSkill
  cast: Cast
  remaining: number
  attackIn: number
}

const HUNT_REACH = 260
const LEAP_SPEED = 260
const SWARM_SPEED = 200
const DIVE_LINE_RADIUS = 14
const TREE_INTERVAL = 1
const SPAWN_GAP = 16

export const castSummon: CastFn = (world, owned, def, level) => {
  const current = world.summons.filter((summon) => summon.skill === owned)
  const { x, y } = world.hero
  const cast = newCast()
  for (const summon of current) {
    summon.cast = cast
    summon.remaining = level.duration
    if (def.id === 'linhMoc') Object.assign(summon, { x, y })
  }
  for (let index = current.length; index < level.count; index++) {
    const offset = (index - (level.count - 1) / 2) * SPAWN_GAP
    world.summons.push({ skill: owned, cast, x: x + offset, y, remaining: level.duration, attackIn: 0 })
  }
  announce(world, owned, level.radius, [world.hero])
  return true
}

export function stepSummons(world: World): void {
  const ranks = new Map<OwnedSkill, number>()
  for (const summon of world.summons) {
    const rank = ranks.get(summon.skill) ?? 0
    ranks.set(summon.skill, rank + 1)
    const { levels } = skillById(summon.skill.skillId)
    act(world, summon, levels[summon.skill.level - 1], rank)
    summon.remaining = countdown(summon.remaining)
    if (summon.remaining === 0) queueBurst(world, summon.skill, summon.cast, summon.x, summon.y)
  }
  world.summons = world.summons.filter((summon) => summon.remaining > 0)
}

function act(world: World, summon: Summon, level: SkillLevel, rank: number): void {
  summon.attackIn = countdown(summon.attackIn)
  if (summon.skill.skillId === 'linhMoc') return tend(world, summon, level)
  const prey = nearest(world, world.hero, reach(world, HUNT_REACH))
  if (prey.length === 0) return
  const target = prey[rank % prey.length]
  if (summon.skill.skillId === 'goiUng') return dive(world, summon, level, target)
  approach(summon, target, summon.skill.skillId === 'ongDan' ? SWARM_SPEED : LEAP_SPEED)
  if (summon.attackIn > 0 || !circlesTouch({ ...summon, radius: level.radius }, target)) return
  pounce(world, summon, level, world.grid.inCircle(summon.x, summon.y, level.radius))
}

function approach(summon: Summon, target: Point, speed: number): void {
  const distance = Math.hypot(target.x - summon.x, target.y - summon.y)
  if (distance === 0) return
  const travel = Math.min(speed * STEP, distance) / distance
  summon.x += (target.x - summon.x) * travel
  summon.y += (target.y - summon.y) * travel
}

function dive(world: World, summon: Summon, level: SkillLevel, target: Enemy): void {
  if (summon.attackIn > 0) return
  const from = { x: summon.x, y: summon.y }
  summon.x = target.x
  summon.y = target.y
  const hit = new Set(world.grid.inCircle(summon.x, summon.y, level.radius))
  if (hasEffect(summon.skill, 'pierce')) {
    for (const enemy of alongLine(world, from, summon)) hit.add(enemy)
  }
  pounce(world, summon, level, [...hit], from)
}

function alongLine(world: World, from: Point, to: Point): Enemy[] {
  const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / DIVE_LINE_RADIUS) || 1
  return Array.from({ length: steps }, (_, index) => {
    const x = from.x + ((to.x - from.x) * index) / steps
    const y = from.y + ((to.y - from.y) * index) / steps
    return world.grid.inCircle(x, y, DIVE_LINE_RADIUS)
  }).flat()
}

function pounce(world: World, summon: Summon, level: SkillLevel, targets: Enemy[], from: Point = summon): void {
  summon.attackIn = castInterval(world, level) / summonSpeed(world)
  announceAttack(world, summon, level.radius, from)
  queueBurst(world, summon.skill, summon.cast, summon.x, summon.y)
  for (const enemy of targets) strikeEnemy(world, enemy, { skill: summon.skill, cast: summon.cast, damage: 0 })
}

function tend(world: World, tree: Summon, level: SkillLevel): void {
  if (hasEffect(tree.skill, 'slow')) {
    for (const enemy of world.grid.inCircle(tree.x, tree.y, level.radius)) applyStatus(enemy, 'slow', SLOW_POWER)
  }
  if (tree.attackIn > 0) return
  tree.attackIn = TREE_INTERVAL / summonSpeed(world)
  if (Math.hypot(world.hero.x - tree.x, world.hero.y - tree.y) > level.radius) return
  const amount = level.damage * leechMultiplier(world)
  healHero(world, amount)
  const { x, y } = world.hero
  const { skillId, level: rank } = tree.skill
  world.events.push({ type: 'heal', x, y, amount, skillId, level: rank })
}

function summonSpeed(world: World): number {
  return neigongOf(world).summonSpeed ?? 1
}

function announceAttack(world: World, summon: Summon, radius: number, from: Point): void {
  const { skillId, level } = summon.skill
  const { x, y } = summon
  world.events.push({ type: 'attack', skillId, level, x, y, radius, from: { x: from.x, y: from.y } })
}

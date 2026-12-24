import { skillById } from '../data/skills'
import type { OwnedSkill } from '../rules/build'
import { countdown } from './arena'
import { reach } from './behaviors/shared'
import { queueBlast, queueBurst } from './blasts'
import type { Cast } from './cast'
import { hasEffect, strikeEnemy } from './combat'
import type { Enemy } from './enemies'
import type { World } from './world'

export interface Guard {
  skill: OwnedSkill
  cast: Cast
  charges: number
  remaining: number
}

export function stepGuards(world: World): void {
  for (const guard of world.guards) guard.remaining = countdown(guard.remaining)
  world.guards = world.guards.filter((guard) => guard.remaining > 0 && guard.charges > 0)
}

export function blockWithGuard(world: World, amount: number, attacker: Enemy | null): number {
  const guard = world.guards.find((candidate) => candidate.charges > 0)
  if (!guard) return amount
  const { skillId, level } = guard.skill
  guard.charges--
  const { x, y } = world.hero
  world.events.push({ type: 'block', x, y, amount, skillId, level, radius: pushRadius(world, guard.skill) })
  retaliate(world, guard, attacker)
  return 0
}

function pushRadius(world: World, skill: OwnedSkill): number {
  return reach(world, skillById(skill.skillId).levels[skill.level - 1].radius)
}

function retaliate(world: World, { skill, cast }: Guard, attacker: Enemy | null): void {
  const { x, y } = world.hero
  if (hasEffect(skill, 'knockback')) queueBlast(world, { x, y, radius: pushRadius(world, skill), skill, cast, pushOnly: true })
  if (!attacker || attacker.dead) return
  queueBurst(world, skill, cast, attacker.x, attacker.y)
  strikeEnemy(world, attacker, { skill, cast, damage: 0 })
}

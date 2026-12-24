import { skillById } from '../data/skills'
import type { OwnedSkill } from '../rules/build'
import { countdown } from './arena'
import { queueBlast, queueBurst } from './blasts'
import type { World } from './world'

export interface Guard {
  skill: OwnedSkill
  charges: number
  remaining: number
}

export function stepGuards(world: World): void {
  for (const guard of world.guards) guard.remaining = countdown(guard.remaining)
  world.guards = world.guards.filter((guard) => guard.remaining > 0 && guard.charges > 0)
}

export function blockWithGuard(world: World, amount: number): number {
  const guard = world.guards.find((candidate) => candidate.charges > 0)
  if (!guard) return amount
  const { skillId, level } = guard.skill
  const stats = skillById(skillId).levels[level - 1]
  const blocked = Math.min(amount, stats.damage)
  guard.charges--
  const { x, y } = world.hero
  world.events.push({ type: 'block', x, y, amount: blocked, skillId, level })
  retaliate(world, guard.skill, (stats.radius * world.build.stats.range) / 100)
  return amount - blocked
}

function retaliate(world: World, skill: OwnedSkill, radius: number): void {
  const { x, y } = world.hero
  if (skill.level >= 3 && skillById(skill.skillId).level3Effect === 'knockback') {
    queueBlast(world, { x, y, radius, skill, pushOnly: true })
  }
  queueBurst(world, skill, x, y)
}

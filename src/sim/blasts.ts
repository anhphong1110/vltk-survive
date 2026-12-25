import type { OwnedSkill } from '../rules/build'
import { formOf } from '../rules/form'
import { isInside } from './arena'
import type { Cast } from './cast'
import { knockback, strikeEnemy } from './combat'
import type { Enemy } from './enemies'
import type { World } from './world'

export interface Blast {
  x: number
  y: number
  radius: number
  damage: number
  skill: OwnedSkill | null
  scale: number
  cast: Cast | null
  burst: boolean
  pushOnly: boolean
}

export type BlastSpec = Pick<Blast, 'x' | 'y' | 'radius'> & Partial<Blast>

export const BURST_FORM = 4
export const BURST_RADIUS = 48
export const BURST_SCALE = 0.5

export function queueBlast(world: World, spec: BlastSpec): void {
  world.blasts.push({ damage: 0, skill: null, scale: 1, cast: null, burst: false, pushOnly: false, ...spec })
}

export function queueBurst(world: World, skill: OwnedSkill, cast: Cast | null, x: number, y: number): void {
  if (formOf(skill.level) < BURST_FORM) return
  queueBlast(world, { x, y, radius: BURST_RADIUS, skill, scale: BURST_SCALE, cast, burst: true })
}

export function stepBlasts(world: World): void {
  const due = world.blasts
  world.blasts = []
  if (due.length > 0) world.grid.rebuild(world.enemies)
  for (const blast of due) detonate(world, blast)
}

function detonate(world: World, blast: Blast): void {
  const { x, y, radius, skill, cast } = blast
  const targets = world.grid.inCircle(x, y, radius)
  if (blast.pushOnly) {
    for (const enemy of targets) knockback(world, enemy, cast)
    return
  }
  world.events.push({ type: 'explosion', x, y, radius, skillId: skill?.skillId ?? null, level: skill?.level ?? 1, hostile: false })
  for (const enemy of targets) {
    if (!blast.burst || !cast || claimBurst(cast, enemy)) strikeEnemy(world, enemy, blast)
  }
}

function claimBurst(cast: Cast, enemy: Enemy): boolean {
  if (cast.burst.has(enemy.id) || (cast.bounds && !isInside(cast.bounds, enemy))) return false
  cast.burst.add(enemy.id)
  return true
}

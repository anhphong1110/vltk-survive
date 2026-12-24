import type { OwnedSkill } from '../rules/build'
import { knockback, strikeEnemy } from './combat'
import type { World } from './world'

export interface Blast {
  x: number
  y: number
  radius: number
  damage: number
  skill: OwnedSkill | null
  scale: number
  pushOnly: boolean
}

export type BlastSpec = Pick<Blast, 'x' | 'y' | 'radius'> & Partial<Blast>

const BURST_LEVEL = 4
const BURST_RADIUS = 48
const BURST_SCALE = 0.5

export function queueBlast(world: World, spec: BlastSpec): void {
  world.blasts.push({ damage: 0, skill: null, scale: 1, pushOnly: false, ...spec })
}

export function queueBurst(world: World, skill: OwnedSkill, x: number, y: number): void {
  if (skill.level < BURST_LEVEL) return
  queueBlast(world, { x, y, radius: BURST_RADIUS, skill, scale: BURST_SCALE })
}

export function stepBlasts(world: World): void {
  const due = world.blasts
  world.blasts = []
  for (const blast of due) detonate(world, blast)
}

function detonate(world: World, blast: Blast): void {
  const { x, y, radius, skill } = blast
  const targets = world.grid.inCircle(x, y, radius)
  if (blast.pushOnly) {
    for (const enemy of targets) knockback(world, enemy)
    return
  }
  world.events.push({ type: 'explosion', x, y, radius, skillId: skill?.skillId ?? null, level: skill?.level ?? 1 })
  for (const enemy of targets) strikeEnemy(world, enemy, blast)
}

import { attackerOf, living, type Attacker } from './attacker'
import { circlesTouch, clamp, countdown, type Point } from './arena'
import { damageHero } from './combat'
import type { Enemy } from './enemies'
import type { World } from './world'

export interface Telegraph {
  shape: 'circle' | 'line'
  x: number
  y: number
  size: number
  angle: number
  remaining: number
  total: number
  damage?: number
  attacker?: Attacker
  endsWithAttacker?: boolean
  held?: boolean
}

export interface TelegraphSpec {
  shape: Telegraph['shape']
  x: number
  y: number
  size: number
  angle?: number
  duration: number
  damage?: number
  attacker: Enemy
  endsWithAttacker?: boolean
  held?: boolean
}

export const LINE_WIDTH = 24

export function spawnTelegraph(world: World, spec: TelegraphSpec): Telegraph {
  const { attacker, duration, angle = 0, damage = 0, endsWithAttacker = false, held = false, ...shape } = spec
  const telegraph = {
    ...shape,
    angle,
    damage,
    endsWithAttacker,
    held,
    remaining: duration,
    total: duration,
    attacker: attackerOf(attacker),
  }
  world.telegraphs.push(telegraph)
  return telegraph
}

export function stepTelegraphs(world: World): void {
  const due: Telegraph[] = []
  world.telegraphs = world.telegraphs.filter((telegraph) => {
    const { held, endsWithAttacker, attacker } = telegraph
    if ((held || endsWithAttacker) && !living(attacker ?? null)) return false
    telegraph.remaining = countdown(telegraph.remaining)
    if (held || telegraph.remaining > 0) return true
    due.push(telegraph)
    return false
  })
  for (const telegraph of due) strike(world, telegraph)
}

export function releaseHeldTelegraphs(world: World, attacker: Enemy): void {
  world.telegraphs = world.telegraphs.filter((telegraph) => !telegraph.held || telegraph.attacker?.id !== attacker.id)
}

export function lineTouches(
  line: Pick<Telegraph, 'x' | 'y' | 'angle'>,
  circle: Point & { radius: number },
  from: number,
  to: number,
): boolean {
  const dx = circle.x - line.x
  const dy = circle.y - line.y
  const along = dx * Math.cos(line.angle) + dy * Math.sin(line.angle)
  const across = dy * Math.cos(line.angle) - dx * Math.sin(line.angle)
  const halfWidth = LINE_WIDTH / 2
  return Math.hypot(along - clamp(along, from, to), across - clamp(across, -halfWidth, halfWidth)) <= circle.radius
}

function strike(world: World, telegraph: Telegraph): void {
  const { shape, x, y, size, damage, attacker } = telegraph
  if (!damage) return
  if (shape === 'circle') world.events.push({ type: 'explosion', x, y, radius: size, skillId: null, level: 1 })
  const hit =
    shape === 'circle' ? circlesTouch({ x, y, radius: size }, world.hero) : lineTouches(telegraph, world.hero, 0, size)
  if (hit) damageHero(world, damage, living(attacker ?? null))
}

import { isBoss } from '../data/bosses'
import { spawnArea } from './areas'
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
  held?: boolean
  linger?: Linger
}

export interface Linger {
  duration: number
  interval: number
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
  held?: boolean
  linger?: Linger
}

export const LINE_WIDTH = 24
export const MIN_WARNING = 0.7

export function spawnTelegraph(world: World, spec: TelegraphSpec): Telegraph {
  const { attacker, duration, angle = 0, damage = 0, held = false, ...shape } = spec
  if (duration < MIN_WARNING) throw new Error(`Telegraph shorter than ${MIN_WARNING}s: ${duration}s`)
  const telegraph = {
    ...shape,
    angle,
    damage,
    held,
    remaining: duration,
    total: duration,
    attacker: attackerOf(attacker),
  }
  world.telegraphs.push(telegraph)
  if (isBoss(attacker.kind)) world.events.push({ type: 'warning', x: shape.x, y: shape.y })
  return telegraph
}

export function stepTelegraphs(world: World): void {
  const due: Telegraph[] = []
  world.telegraphs = world.telegraphs.filter((telegraph) => {
    const { held, attacker } = telegraph
    if (held && !living(attacker ?? null)) return false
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
  const { shape, x, y, size, angle, damage, attacker, linger } = telegraph
  if (!damage) return
  if (linger) {
    spawnArea(world, { owner: 'enemy', x, y, radius: size, damage, remaining: linger.duration, interval: linger.interval, attacker })
    return
  }
  world.events.push(
    shape === 'circle'
      ? { type: 'explosion', x, y, radius: size, skillId: null, level: 1, hostile: true }
      : { type: 'lineStrike', x, y, angle, length: size },
  )
  const hit =
    shape === 'circle' ? circlesTouch({ x, y, radius: size }, world.hero) : lineTouches(telegraph, world.hero, 0, size)
  if (hit) damageHero(world, damage, living(attacker ?? null))
}

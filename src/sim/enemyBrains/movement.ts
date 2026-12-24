import { ARENA, STEP, clamp, type Point } from '../arena'
import type { Enemy } from '../enemies'
import type { World } from '../world'

export function paceOf(enemy: Enemy): number {
  return enemy.slowFactor * enemy.haste
}

export function approach(enemy: Enemy, target: Point, stopAt: number, speed = enemy.speed): void {
  const distance = Math.hypot(target.x - enemy.x, target.y - enemy.y)
  if (distance <= stopAt) return
  const travel = Math.min(speed * paceOf(enemy) * STEP, distance - stopAt) / distance
  enemy.x += (target.x - enemy.x) * travel
  enemy.y += (target.y - enemy.y) * travel
}

export function retreat(enemy: Enemy, threat: Point): void {
  const angle = Math.atan2(enemy.y - threat.y, enemy.x - threat.x)
  const travel = enemy.speed * paceOf(enemy) * STEP
  enemy.x = clamp(enemy.x + Math.cos(angle) * travel, 0, ARENA.w)
  enemy.y = clamp(enemy.y + Math.sin(angle) * travel, 0, ARENA.h)
}

export function keepDistance({ hero }: World, enemy: Enemy, nearest: number, farthest: number): number {
  const distance = Math.hypot(hero.x - enemy.x, hero.y - enemy.y)
  if (distance < nearest) retreat(enemy, hero)
  else approach(enemy, hero, farthest)
  return distance
}

export function chase({ hero }: World, enemy: Enemy): void {
  approach(enemy, hero, hero.radius)
}

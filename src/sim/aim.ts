import { clamp, type Point } from './arena'
import { nearest } from './behaviors/shared'
import type { Enemy } from './enemies'
import type { Hero } from './hero'
import type { World } from './world'

export const CONE_HALF_ANGLE = (20 * Math.PI) / 180

export function aimHero(hero: Hero, aim: Point | null): void {
  if (!aim) return
  hero.aim.target = { x: aim.x, y: aim.y }
  const dx = aim.x - hero.x
  const dy = aim.y - hero.y
  const distance = Math.hypot(dx, dy)
  if (distance > 0) hero.aim.dir = { x: dx / distance, y: dy / distance }
}

export function aimPoint({ hero }: World, distance: number): Point {
  const dx = hero.aim.target.x - hero.x
  const dy = hero.aim.target.y - hero.y
  const gap = Math.hypot(dx, dy)
  const scale = gap > distance ? distance / gap : 1
  return { x: hero.x + dx * scale, y: hero.y + dy * scale }
}

export function inCone(world: World, distance: number): Enemy[] {
  return nearest(world, world.hero, distance).filter((enemy) => isInCone(world.hero, enemy))
}

function isInCone({ x, y, radius, aim }: Hero, enemy: Enemy): boolean {
  const dx = enemy.x - x
  const dy = enemy.y - y
  const distance = Math.hypot(dx, dy)
  if (distance <= radius + enemy.radius) return true
  const offAim = Math.acos(clamp((dx * aim.dir.x + dy * aim.dir.y) / distance, -1, 1))
  return offAim <= CONE_HALF_ANGLE + Math.asin(Math.min(1, enemy.radius / distance))
}

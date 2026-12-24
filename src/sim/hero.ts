import { ARENA, STEP, clamp, countdown, type Point } from './arena'
import type { Input, World } from './world'

export interface Hero extends Point {
  radius: number
  hp: number
  maxHp: number
  facing: Point
  dashTime: number
  dashCooldown: number
  shield: number
  shieldDelay: number
}

const HERO_RADIUS = 10
const DASH_DURATION = 0.2
const DASH_SPEED = 520

export function createHero(maxHp: number): Hero {
  return {
    x: ARENA.w / 2,
    y: ARENA.h / 2,
    radius: HERO_RADIUS,
    hp: maxHp,
    maxHp,
    facing: { x: 0, y: 1 },
    dashTime: 0,
    dashCooldown: 0,
    shield: 0,
    shieldDelay: 0,
  }
}

export function isDashing(hero: Hero): boolean {
  return hero.dashTime > 0
}

export function stepHero(world: World, input: Input): void {
  const { hero, build } = world
  hero.dashTime = countdown(hero.dashTime)
  hero.dashCooldown = countdown(hero.dashCooldown)
  const moving = input.x !== 0 || input.y !== 0
  if (moving && !isDashing(hero)) {
    const length = Math.hypot(input.x, input.y)
    hero.facing = { x: input.x / length, y: input.y / length }
  }
  if (input.dash && hero.dashCooldown === 0) {
    hero.dashTime = DASH_DURATION
    hero.dashCooldown = build.stats.dashCooldown
  }
  if (isDashing(hero)) move(hero, DASH_SPEED)
  else if (moving) move(hero, build.stats.speed)
}

function move(hero: Hero, speed: number): void {
  hero.x = clamp(hero.x + hero.facing.x * speed * STEP, hero.radius, ARENA.w - hero.radius)
  hero.y = clamp(hero.y + hero.facing.y * speed * STEP, hero.radius, ARENA.h - hero.radius)
}

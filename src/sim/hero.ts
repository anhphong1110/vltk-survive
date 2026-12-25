import { aimHero } from './aim'
import { ARENA, STEP, clamp, countdown, type Point } from './arena'
import type { Input, World } from './world'

export interface Hero extends Point {
  radius: number
  hp: number
  maxHp: number
  heading: Point
  aim: { dir: Point; target: Point }
  dashTime: number
  dashCooldown: number
  shield: number
  shieldDelay: number
  braceTime: number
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
    heading: { x: 0, y: 1 },
    aim: { dir: { x: 0, y: 1 }, target: { x: ARENA.w / 2, y: ARENA.h / 2 } },
    dashTime: 0,
    dashCooldown: 0,
    shield: 0,
    shieldDelay: 0,
    braceTime: 0,
  }
}

export function isDashing(hero: Hero): boolean {
  return hero.dashTime > 0
}

export function stepHero(world: World, input: Input): void {
  const { hero, build } = world
  hero.dashTime = countdown(hero.dashTime)
  hero.dashCooldown = countdown(hero.dashCooldown)
  hero.braceTime = countdown(hero.braceTime)
  const moving = input.x !== 0 || input.y !== 0
  if (moving && !isDashing(hero)) {
    const length = Math.hypot(input.x, input.y)
    hero.heading = { x: input.x / length, y: input.y / length }
  }
  if (input.dash && hero.dashCooldown === 0) {
    hero.dashTime = DASH_DURATION
    hero.dashCooldown = build.stats.dashCooldown
  }
  if (isDashing(hero)) move(hero, DASH_SPEED)
  else if (moving) move(hero, build.stats.speed)
  aimHero(hero, input.aim)
}

function move(hero: Hero, speed: number): void {
  const { x, y } = hero
  hero.x = clamp(x + hero.heading.x * speed * STEP, hero.radius, ARENA.w - hero.radius)
  hero.y = clamp(y + hero.heading.y * speed * STEP, hero.radius, ARENA.h - hero.radius)
  hero.aim.target = { x: hero.aim.target.x + hero.x - x, y: hero.aim.target.y + hero.y - y }
}

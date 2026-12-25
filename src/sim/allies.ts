import { HO_PHU } from '../data/relics'
import { STEP, countdown, type Point } from './arena'
import { strikeEnemy } from './combat'
import type { Enemy } from './enemies'
import type { World } from './world'

export interface Ally extends Point {
  radius: number
  remaining: number
  attackIn: number
}

const ALLY_RADIUS = 8
const SPAWN_GAP = 24

export function stepAllies(world: World): void {
  if (!world.relics.includes('hoPhuHacLam')) return
  for (const ally of world.allies) act(world, ally)
  world.allies = world.allies.filter((ally) => ally.remaining > 0)
  if (isSummonDue(world.time)) summonAllies(world)
}

function isSummonDue(time: number): boolean {
  const since = time - HO_PHU.first + STEP / 2
  return since >= 0 && since % HO_PHU.period < STEP
}

function summonAllies(world: World): void {
  const { x, y } = world.hero
  for (let index = 0; index < HO_PHU.count; index++) {
    const offset = (index - (HO_PHU.count - 1) / 2) * SPAWN_GAP
    world.allies.push({ x: x + offset, y, radius: ALLY_RADIUS, remaining: HO_PHU.duration, attackIn: 0 })
  }
}

function act(world: World, ally: Ally): void {
  ally.remaining = countdown(ally.remaining)
  ally.attackIn = countdown(ally.attackIn)
  const prey = preyNearCursor(world)
  if (ally.remaining === 0 || !prey) return
  const reach = HO_PHU.reach + prey.radius
  approach(ally, prey, reach)
  if (ally.attackIn > 0 || Math.hypot(prey.x - ally.x, prey.y - ally.y) > reach) return
  ally.attackIn = HO_PHU.interval
  strikeEnemy(world, prey, { skill: null, damage: (HO_PHU.damage * world.build.stats.damage) / 100 })
}

function preyNearCursor({ enemies, hero }: World): Enemy | null {
  const gap = ({ x, y }: Point) => (x - hero.aim.target.x) ** 2 + (y - hero.aim.target.y) ** 2
  return enemies.reduce<Enemy | null>(
    (best, enemy) => (enemy.dead || (best && gap(best) <= gap(enemy)) ? best : enemy),
    null,
  )
}

function approach(ally: Ally, target: Point, stopAt: number): void {
  const distance = Math.hypot(target.x - ally.x, target.y - ally.y)
  if (distance <= stopAt) return
  const travel = Math.min(HO_PHU.speed * STEP, distance - stopAt) / distance
  ally.x += (target.x - ally.x) * travel
  ally.y += (target.y - ally.y) * travel
}

import type { OwnedSkill } from '../../rules/build'
import { queueBurst } from '../blasts'
import type { Cast } from '../cast'
import { strikeEnemy } from '../combat'
import { isInside, viewRect, type Point } from '../arena'
import { slowAround } from '../manuals'
import type { World } from '../world'
import { nearest } from './shared'

export const TARGET_REACH = 220

export function landStrikes(world: World, owned: OwnedSkill, points: readonly Point[], radius: number, cast: Cast, scale = 1): void {
  for (const { x, y } of points) {
    let struck = false
    for (const enemy of world.grid.inCircle(x, y, radius)) {
      if (cast.struck?.has(enemy.id) || (cast.bounds && !isInside(cast.bounds, enemy))) continue
      cast.struck?.add(enemy.id)
      strikeEnemy(world, enemy, { skill: owned, cast, damage: 0, scale })
      struck = true
    }
    if (struck) slowAround(world, owned, { x, y })
    queueBurst(world, owned, cast, x, y)
  }
}

export function seenFrom(world: World) {
  const view = viewRect(world.hero)
  const centre = { x: view.x + view.w / 2, y: view.y + view.h / 2 }
  const seen = nearest(world, centre, Math.hypot(view.w, view.h) / 2).filter((enemy) => !enemy.dead && isInside(view, enemy))
  return { view, seen }
}

export function screenPoints(world: World, count: number) {
  const { view, seen } = seenFrom(world)
  const points: Point[] = []
  while (points.length < count) {
    const target = seen.length > 0 ? seen.splice(world.rng.int(seen.length), 1)[0] : randomPoint(world, view)
    points.push({ x: target.x, y: target.y })
  }
  return { view, points }
}

function randomPoint({ rng }: World, view: ReturnType<typeof viewRect>): Point {
  return { x: view.x + rng.next() * view.w, y: view.y + rng.next() * view.h }
}

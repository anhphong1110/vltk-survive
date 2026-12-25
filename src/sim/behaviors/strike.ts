import { aimPoint } from '../aim'
import { isInside, viewRect, type Point, type Rect } from '../arena'
import { queueBurst } from '../blasts'
import { newCast } from '../cast'
import { strikeEnemy } from '../combat'
import { callSkyBolts } from '../echoes'
import type { World } from '../world'
import { announce, nearest, reach, spreadCentres, type CastFn } from './shared'

const TARGET_REACH = 220
const SCREEN_WIDE = ['thienHoa', 'thienKiep', 'lacVuDao']

export const castStrike: CastFn = (world, owned, def, level) => {
  const view = SCREEN_WIDE.includes(def.id) ? viewRect(world.hero) : null
  const points = view
    ? screenPoints(world, view, level.count)
    : spreadCentres([aimPoint(world, reach(world, TARGET_REACH))], level.count, level.radius)
  announce(world, owned, level.radius, points)
  const cast = newCast(view)
  for (const { x, y } of points) {
    for (const enemy of world.grid.inCircle(x, y, level.radius)) {
      if (!view || isInside(view, enemy)) strikeEnemy(world, enemy, { skill: owned, cast, damage: 0 })
    }
    queueBurst(world, owned, cast, x, y)
  }
  if (def.id === 'tranPhu') {
    for (const point of points) callSkyBolts(world, owned, point, cast)
  }
  return true
}

function screenPoints(world: World, view: Rect, count: number): Point[] {
  const centre = { x: view.x + view.w / 2, y: view.y + view.h / 2 }
  const seen = nearest(world, centre, Math.hypot(view.w, view.h) / 2).filter((enemy) => isInside(view, enemy))
  const points: Point[] = []
  while (points.length < count) {
    const target = seen.length > 0 ? seen.splice(world.rng.int(seen.length), 1)[0] : randomPoint(world, view)
    points.push({ x: target.x, y: target.y })
  }
  return points
}

function randomPoint({ rng }: World, view: Rect): Point {
  return { x: view.x + rng.next() * view.w, y: view.y + rng.next() * view.h }
}

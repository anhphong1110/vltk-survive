import { viewRect, type Point, type Rect } from '../arena'
import { queueBurst } from '../blasts'
import { strikeEnemy } from '../combat'
import type { World } from '../world'
import { announce, nearest, reach, spreadCentres, type CastFn } from './shared'

const TARGET_REACH = 220
const SCREEN_WIDE = ['thienHoa', 'thienKiep', 'manThienVu']

export const castStrike: CastFn = (world, owned, def, level) => {
  const view = SCREEN_WIDE.includes(def.id) ? viewRect(world.hero) : null
  const points = view
    ? screenPoints(world, view, level.count)
    : spreadCentres(nearest(world, world.hero, reach(world, TARGET_REACH)), level.count, level.radius)
  if (points.length === 0) return false
  announce(world, owned, level.radius, points)
  for (const { x, y } of points) {
    for (const enemy of world.grid.inCircle(x, y, level.radius)) {
      if (!view || isInside(view, enemy)) strikeEnemy(world, enemy, { skill: owned, damage: 0 })
    }
    queueBurst(world, owned, x, y)
  }
  return true
}

function screenPoints(world: World, view: Rect, count: number): Point[] {
  const centre = { x: view.x + view.w / 2, y: view.y + view.h / 2 }
  const seen = nearest(world, centre, Math.hypot(view.w, view.h) / 2).filter((enemy) => isInside(view, enemy))
  if (seen.length === 0) return []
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

function isInside(view: Rect, { x, y }: Point): boolean {
  return x >= view.x && x <= view.x + view.w && y >= view.y && y <= view.y + view.h
}

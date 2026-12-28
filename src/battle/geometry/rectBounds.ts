import type { Point } from '../../art/point.ts'
import { boundsOf, type Bounds } from './telegraphShape.ts'

export function turned({ x, y }: Point, angle: number): Point {
  return { x: x * Math.cos(angle) - y * Math.sin(angle), y: x * Math.sin(angle) + y * Math.cos(angle) }
}

export function rectBounds(
  anchor: Point,
  size: { width: number; height: number },
  pivot: Point,
  transform: (corner: Point) => Point,
): Bounds {
  const corners = [-pivot.x, 1 - pivot.x].flatMap((across) =>
    [-pivot.y, 1 - pivot.y].map((down) => {
      const corner = transform({ x: across * size.width, y: down * size.height })
      return { x: anchor.x + corner.x, y: anchor.y + corner.y }
    }),
  )
  return boundsOf([corners])
}

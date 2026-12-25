import type { Point, Rect } from '../../sim/arena'

export type Reach = (area: Rect) => boolean

export function reachesRect(rect: Rect): Reach {
  return (area) => area.x < rect.x + rect.w && rect.x < area.x + area.w && area.y < rect.y + rect.h && rect.y < area.y + area.h
}

export function reachesCircle({ x, y }: Point, radius: number): Reach {
  return (area) => Math.hypot(x - clampTo(x, area.x, area.w), y - clampTo(y, area.y, area.h)) < radius
}

export function reachesSegment(from: Point, to: Point, width: number): Reach {
  const length = Math.hypot(to.x - from.x, to.y - from.y)
  const along = { x: (to.x - from.x) / length, y: (to.y - from.y) / length }
  const across = { x: -along.y, y: along.x }
  const half = width / 2
  const corners = [from, to].flatMap((end) => [-half, half].map((side) => ({ x: end.x + across.x * side, y: end.y + across.y * side })))
  const axes = [{ x: 1, y: 0 }, { x: 0, y: 1 }, along, across]
  return (area) => {
    const zone = [area.x, area.x + area.w].flatMap((x) => [area.y, area.y + area.h].map((y) => ({ x, y })))
    return axes.every((axis) => overlapOn(axis, corners, zone))
  }
}

function clampTo(value: number, start: number, length: number): number {
  return Math.min(Math.max(value, start), start + length)
}

function overlapOn(axis: Point, first: readonly Point[], second: readonly Point[]): boolean {
  const span = (points: readonly Point[]) => {
    const values = points.map((point) => point.x * axis.x + point.y * axis.y)
    return [Math.min(...values), Math.max(...values)]
  }
  const [a, b] = span(first)
  const [c, d] = span(second)
  return a < d && c < b
}

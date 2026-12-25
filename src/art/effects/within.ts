import { clamp, type Point } from '../../sim/arena'
import type { EffectPainter } from './painter'

export interface Circle extends Point {
  radius: number
}

export interface Region {
  share(x: number, y: number, width: number, height: number, angle: number): number
  hold(point: Point): Point
}

const distance = (from: Point, to: Point) => Math.hypot(to.x - from.x, to.y - from.y)

function pulled(point: Point, circle: Circle): Point {
  const share = circle.radius / distance(circle, point)
  return { x: circle.x + (point.x - circle.x) * share, y: circle.y + (point.y - circle.y) * share }
}

export function circles(list: readonly Circle[]): Region {
  return {
    share: (x, y, width, height) =>
      (2 * Math.max(...list.map((circle) => circle.radius - distance(circle, { x, y })))) / Math.max(width, height),
    hold(point) {
      if (list.some((circle) => distance(circle, point) <= circle.radius)) return point
      const edges = list.map((circle) => pulled(point, circle))
      return edges.reduce((best, edge) => (distance(edge, point) < distance(best, point) ? edge : best))
    },
  }
}

export function column(foot: Point, radius: number): Region {
  return {
    share(x, y, width, height, angle) {
      const cos = Math.abs(Math.cos(angle))
      const sin = Math.abs(Math.sin(angle))
      const across = (radius - Math.abs(x - foot.x)) / ((width * cos + height * sin) / 2)
      const down = (radius - (y - foot.y)) / ((width * sin + height * cos) / 2)
      return Math.min(across, down)
    },
    hold: ({ x, y }) => ({ x: clamp(x, foot.x - radius, foot.x + radius), y: Math.min(y, foot.y + radius) }),
  }
}

export function within(painter: EffectPainter, region: Region): EffectPainter {
  return {
    draw(shape, x, y, width, height, color, alpha, angle) {
      const share = Math.min(1, region.share(x, y, width, height, angle ?? 0))
      if (share > 0) painter.draw(shape, x, y, width * share, height * share, color, alpha, angle)
    },
    line: (from, to, width, color, alpha) => painter.line(region.hold(from), region.hold(to), width, color, alpha),
    sprite: (key, frame, x, y, options) => painter.sprite(key, frame, x, y, options),
  }
}

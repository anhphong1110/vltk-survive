import type { Point } from '../../sim/arena'
import type { EffectPainter } from './painter'

export function within(painter: EffectPainter, centre: Point, radius: number): EffectPainter {
  const held = (point: Point) => {
    const distance = Math.hypot(point.x - centre.x, point.y - centre.y)
    if (distance <= radius) return point
    const share = radius / distance
    return { x: centre.x + (point.x - centre.x) * share, y: centre.y + (point.y - centre.y) * share }
  }
  return {
    draw(shape, x, y, width, height, color, alpha, angle) {
      const room = 2 * (radius - Math.hypot(x - centre.x, y - centre.y))
      if (room <= 0) return
      const share = Math.min(1, room / Math.max(width, height))
      painter.draw(shape, x, y, width * share, height * share, color, alpha, angle)
    },
    line: (from, to, width, color, alpha) => painter.line(held(from), held(to), width, color, alpha),
    sprite: (key, frame, x, y, options) => painter.sprite(key, frame, x, y, options),
  }
}

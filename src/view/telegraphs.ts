import type { Telegraph } from '../sim/world'
import { COLORS } from './colors'
import type { Painter } from './painter'

const LINE_WIDTH = 24

export function drawTelegraphs(painter: Painter, telegraphs: readonly Telegraph[]): void {
  for (const { shape, x, y, size, angle, remaining, total } of telegraphs) {
    const progress = 1 - remaining / total
    if (shape === 'circle') {
      painter.disc(x, y, size, COLORS.danger, 0.25)
      painter.disc(x, y, size * progress, COLORS.danger, 0.3)
      painter.ring(x, y, size, COLORS.danger)
      continue
    }
    const from = { x, y }
    const to = { x: x + Math.cos(angle) * size, y: y + Math.sin(angle) * size }
    painter.line(from, to, LINE_WIDTH, COLORS.danger, 0.3)
    painter.line(from, to, LINE_WIDTH * progress, COLORS.danger, 0.4)
  }
}

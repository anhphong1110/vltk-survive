import type { Point } from '../sim/arena'
import { LINE_WIDTH } from '../sim/telegraphs'
import type { Telegraph } from '../sim/world'
import { COLORS } from './colors'
import type { Painter } from './painter'

const OUTLINE_WIDTH = 2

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
    outline(painter, from, to, angle)
  }
}

function outline(painter: Painter, from: Point, to: Point, angle: number): void {
  const inset = (LINE_WIDTH - OUTLINE_WIDTH) / 2
  const side = { x: -Math.sin(angle) * inset, y: Math.cos(angle) * inset }
  const corner = (end: Point, sign: number) => ({ x: end.x + side.x * sign, y: end.y + side.y * sign })
  for (const sign of [-1, 1]) painter.line(corner(from, sign), corner(to, sign), OUTLINE_WIDTH, COLORS.danger, 1)
  for (const end of [from, to]) painter.line(corner(end, -1), corner(end, 1), OUTLINE_WIDTH, COLORS.danger, 1)
}

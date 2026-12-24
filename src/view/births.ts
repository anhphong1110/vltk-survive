import { ENEMIES } from '../data/enemies'
import type { Birth } from '../sim/births'
import { COLORS } from './colors'
import type { Painter } from './painter'

export function drawBirths(painter: Painter, births: readonly Birth[]): void {
  for (const { kind, x, y, remaining, total } of births) {
    const { radius } = ENEMIES[kind]
    painter.disc(x, y, radius * (1 - remaining / total), COLORS.silver, 0.45)
    painter.ring(x, y, radius, COLORS.silver, 0.9)
  }
}

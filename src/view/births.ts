import { feetBelow } from '../art/figures/types'
import { ENEMIES } from '../data/enemies'
import type { Birth } from '../sim/births'
import { COLORS } from './colors'
import type { Painter } from './painter'

export function drawBirths(painter: Painter, births: readonly Birth[]): void {
  for (const { kind, x, y, remaining, total } of births) {
    const { radius } = ENEMIES[kind]
    const feet = y + feetBelow(radius)
    const grown = radius * 2 * (1 - remaining / total)
    painter.draw('disc', x, feet, grown, grown * 0.45, COLORS.clay, 0.45)
    painter.draw('ring', x, feet, radius * 2.2, radius, COLORS.clay, 0.9)
  }
}

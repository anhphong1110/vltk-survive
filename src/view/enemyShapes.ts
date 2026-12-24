import type { EnemyKind } from '../data/enemies'
import type { Enemy } from '../sim/world'
import { COLORS, ELEMENT_COLORS } from './colors'
import type { Painter } from './painter'

type Body = (painter: Painter, enemy: Enemy, color: number) => void

const jar: Body = (painter, { x, y, radius }, color) => {
  painter.disc(x, y, radius, COLORS.black, 0.8)
  painter.disc(x, y, radius - 2, color, 0.75)
  painter.draw('square', x, y - radius + 2, radius, 4, COLORS.trunk)
}

const BODIES: Record<EnemyKind, Body> = {
  chumTinh: jar,
  roiGiay(painter, { x, y, radius }, color) {
    painter.draw('diamond', x, y, radius * 2, radius * 2.4, color, 0.85)
    painter.draw('square', x, y, radius * 0.5, radius * 0.5, COLORS.black, 0.7)
  },
  denLongMa(painter, { x, y, radius }, color) {
    painter.draw('disc', x, y, radius * 1.7, radius * 2.4, color, 0.9)
    painter.draw('square', x, y - radius * 1.2, radius, 4, COLORS.silver)
    painter.draw('square', x, y + radius * 1.2, radius, 4, COLORS.silver)
    painter.draw('diamond', x, y + radius * 1.6, 5, 9, COLORS.danger)
  },
  suTuDa(painter, { x, y, radius }, color) {
    painter.draw('square', x, y, radius * 2, radius * 1.8, COLORS.silver)
    for (const side of [-1, 1]) {
      painter.draw('diamond', x + side * radius * 0.7, y - radius, radius * 0.8, radius, COLORS.silver)
      painter.draw('square', x + side * radius * 0.4, y - radius * 0.2, 5, 5, color)
    }
    painter.draw('square', x, y + radius * 0.5, radius, 4, COLORS.black, 0.8)
  },
  chuongNut(painter, { x, y, radius }, color) {
    painter.disc(x, y - radius * 0.25, radius * 0.8, color)
    painter.draw('square', x, y + radius * 0.3, radius * 1.6, radius, color)
    painter.draw('square', x, y + radius * 0.85, radius * 2.2, 5, COLORS.trunk)
    painter.line({ x, y: y - radius }, { x: x - 3, y }, 2, COLORS.black)
    painter.line({ x: x - 3, y }, { x: x + 3, y: y + radius * 0.7 }, 2, COLORS.black)
  },
  moGo(painter, { x, y, radius }, color) {
    painter.draw('disc', x, y, radius * 2.5, radius * 1.7, COLORS.trunk)
    painter.draw('square', x, y + 2, radius * 1.6, 4, COLORS.black, 0.9)
    painter.disc(x, y - radius * 0.45, 3, color)
  },
}

export function drawBody(painter: Painter, enemy: Enemy): void {
  BODIES[enemy.kind](painter, enemy, ELEMENT_COLORS[enemy.element])
}

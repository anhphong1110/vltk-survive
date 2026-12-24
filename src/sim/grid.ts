import { ARENA, circlesTouch, clamp } from './arena'
import type { Enemy } from './enemies'

export interface Grid {
  rebuild(enemies: readonly Enemy[]): void
  inCircle(x: number, y: number, radius: number): Enemy[]
}

export const CELL = 48
const COLUMNS = Math.ceil(ARENA.w / CELL)
const ROWS = Math.ceil(ARENA.h / CELL)

const column = (x: number) => clamp(Math.floor(x / CELL), 0, COLUMNS - 1)
const row = (y: number) => clamp(Math.floor(y / CELL), 0, ROWS - 1)

export function createGrid(): Grid {
  const cells: Enemy[][] = Array.from({ length: COLUMNS * ROWS }, () => [])
  let largestRadius = 0

  return {
    rebuild(enemies) {
      for (const cell of cells) cell.length = 0
      largestRadius = 0
      for (const enemy of enemies) {
        if (enemy.dead) continue
        cells[row(enemy.y) * COLUMNS + column(enemy.x)].push(enemy)
        largestRadius = Math.max(largestRadius, enemy.radius)
      }
    },
    inCircle(x, y, radius) {
      const circle = { x, y, radius }
      const reach = radius + largestRadius
      const found: Enemy[] = []
      for (let r = row(y - reach); r <= row(y + reach); r++) {
        for (let c = column(x - reach); c <= column(x + reach); c++) {
          for (const enemy of cells[r * COLUMNS + c]) {
            if (!enemy.dead && circlesTouch(circle, enemy)) found.push(enemy)
          }
        }
      }
      return found
    },
  }
}

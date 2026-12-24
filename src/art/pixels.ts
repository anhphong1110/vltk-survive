export type Action = 'idle' | 'run' | 'dash'
export type Side = 'down' | 'up' | 'left' | 'right'
export type AnimKey = `${Action}-${Side}`

export interface PixelSprite {
  width: number
  height: number
  palette: Record<string, string>
  frames: Record<AnimKey, string[][]>
}

export const ACTIONS: readonly Action[] = ['idle', 'run', 'dash']
export const SIDES: readonly Side[] = ['down', 'up', 'left', 'right']
export const ANIM_LENGTHS: Record<Action, number> = { idle: 2, run: 4, dash: 1 }
export const ANIM_KEYS: readonly AnimKey[] = ACTIONS.flatMap((action) => SIDES.map((side): AnimKey => `${action}-${side}`))

export const CLEAR = '.'
export const INK = 'K'

export type PixelGrid = string[][]

export function createGrid(width: number, height: number): PixelGrid {
  return Array.from({ length: height }, () => Array<string>(width).fill(CLEAR))
}

export function put(grid: PixelGrid, x: number, y: number, pixel: string): void {
  if (y >= 0 && y < grid.length && x >= 0 && x < grid[y].length) grid[y][x] = pixel
}

export function stamp(grid: PixelGrid, part: readonly string[], left: number, top: number): void {
  part.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] !== CLEAR) put(grid, left + x, top + y, row[x])
  })
}

export function outlined(grid: PixelGrid): string[] {
  const solid = (x: number, y: number) => (grid[y]?.[x] ?? CLEAR) !== CLEAR
  return grid.map((row, y) =>
    row
      .map((pixel, x) => (pixel === CLEAR && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) ? INK : pixel))
      .join(''),
  )
}

export function mirrored(rows: readonly string[]): string[] {
  return rows.map((row) => [...row].reverse().join(''))
}

export function animate(frame: (action: Action, side: Side, index: number) => string[]): Record<AnimKey, string[][]> {
  const frames = {} as Record<AnimKey, string[][]>
  for (const action of ACTIONS) {
    for (const side of SIDES) {
      frames[`${action}-${side}`] = Array.from({ length: ANIM_LENGTHS[action] }, (_, index) => frame(action, side, index))
    }
  }
  return frames
}

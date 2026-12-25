import { mirrored, put, stamp, type PixelGrid } from '../pixels'

export type Shade = (offset: number, depth: number) => string

export const flat = (pixel: string): Shade => () => pixel

export function lit(tones: string): Shade {
  return (offset, depth) => {
    const level = (offset * 0.75 + (depth - 0.45) * 0.9 + 1) / 2
    return tones[Math.max(0, Math.min(tones.length - 1, Math.floor(level * tones.length)))]
  }
}

export function span(grid: PixelGrid, cx: number, y: number, half: number, shade: Shade, depth = 0.5): void {
  for (let x = -half; x < half; x++) put(grid, cx + x, y, shade((x + 0.5) / half, depth))
}

export function column(grid: PixelGrid, cx: number, top: number, halves: readonly number[], shade: Shade, shear = 0): void {
  halves.forEach((half, index) => {
    const depth = index / Math.max(1, halves.length - 1)
    span(grid, cx + Math.round(shear * (depth - 0.5)), top + index, half, shade, depth)
  })
}

export function taper(from: number, to: number, rows: number): number[] {
  return Array.from({ length: rows }, (_, row) => Math.round(from + ((to - from) * row) / Math.max(1, rows - 1)))
}

export function oval(grid: PixelGrid, cx: number, cy: number, rx: number, ry: number, shade: Shade): void {
  for (let y = -ry; y < ry; y++) {
    const half = Math.round(rx * Math.sqrt(1 - ((y + 0.5) / ry) ** 2))
    span(grid, cx, cy + y, half, shade, (y + ry) / (2 * ry - 1))
  }
}

function thinLine(grid: PixelGrid, fromX: number, fromY: number, toX: number, toY: number, pixel: string): void {
  const steps = Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY), 1)
  for (let step = 0; step <= steps; step++) {
    put(grid, Math.round(fromX + ((toX - fromX) * step) / steps), Math.round(fromY + ((toY - fromY) * step) / steps), pixel)
  }
}

export function line(grid: PixelGrid, fromX: number, fromY: number, toX: number, toY: number, pixel: string, thickness = 1): void {
  for (let dx = 0; dx < thickness; dx++) {
    for (let dy = 0; dy < thickness; dy++) thinLine(grid, fromX + dx, fromY + dy, toX + dx, toY + dy, pixel)
  }
}

export function stampPair(grid: PixelGrid, leftPart: readonly string[], cx: number, gap: number, top: number): void {
  stamp(grid, leftPart, cx - gap - leftPart[0].length, top)
  stamp(grid, mirrored(leftPart), cx + gap, top)
}

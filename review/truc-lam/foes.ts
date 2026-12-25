import { CELL, FEET, foeCell, SHEETS, type FoeKey } from '../../src/art/figures/foes'
import type { Point } from '../../src/sim/arena'

export {
  ALLY_SCARF, foeCell, foeKey, RUN_FRAMES, type ActorKind, type FoeCell, type FoeKey,
} from '../../src/art/figures/foes'

const tinted = new WeakMap<HTMLImageElement, Map<string, HTMLCanvasElement>>()

function tint(mask: HTMLImageElement, color: string): HTMLCanvasElement {
  const byColor = tinted.get(mask) ?? new Map<string, HTMLCanvasElement>()
  tinted.set(mask, byColor)
  let sheet = byColor.get(color)
  if (!sheet) {
    sheet = document.createElement('canvas')
    sheet.width = mask.naturalWidth
    sheet.height = mask.naturalHeight
    const paint = sheet.getContext('2d')!
    paint.drawImage(mask, 0, 0)
    paint.globalCompositeOperation = 'source-in'
    paint.fillStyle = color
    paint.fillRect(0, 0, sheet.width, sheet.height)
    byColor.set(color, sheet)
  }
  return sheet
}

export interface Figure {
  key: FoeKey
  at: Point
  frame: number
  scarf: string
  ally?: boolean
  size?: number
}

export function drawFigure(
  ctx: CanvasRenderingContext2D,
  images: Record<string, HTMLImageElement>,
  figure: Figure,
  toward: Point,
) {
  const { sheet, row, shadow, size: natural } = foeCell(figure.key)
  const size = figure.size ?? natural
  ctx.save()
  ctx.translate(figure.at.x, figure.at.y)
  ctx.fillStyle = 'rgba(10, 14, 8, 0.3)'
  ctx.beginPath()
  ctx.ellipse(0, 0, shadow, shadow * 0.36, 0, 0, Math.PI * 2)
  ctx.fill()
  if (figure.ally) {
    ctx.strokeStyle = '#6cf08a'
    ctx.lineWidth = 1.5
    ctx.stroke()
  }
  if (figure.at.x > toward.x) ctx.scale(-1, 1)
  const scale = size / CELL
  const art = images[SHEETS[sheet].art]
  const mask = images[SHEETS[sheet].mask]
  const sx = figure.frame * CELL
  const sy = row * CELL
  const [dx, dy] = [-FEET.x * scale, -FEET.y * scale]
  if (art) ctx.drawImage(art, sx, sy, CELL, CELL, dx, dy, size, size)
  if (mask) ctx.drawImage(tint(mask, figure.scarf), sx, sy, CELL, CELL, dx, dy, size, size)
  ctx.restore()
}

import type { EnemyKind } from '../../src/data/enemies'
import type { BossId } from '../../src/data/waves'
import type { Point } from '../../src/sim/arena'

export type ActorKind = EnemyKind | BossId | 'ally'
export type FoeKey = Exclude<ActorKind, 'songSu'> | 'songSu0' | 'songSu1'

export interface FoeCell {
  sheet: 'foes' | 'more'
  row: number
  size: number
  shadow: number
}

export const RUN_FRAMES = 6
export const ALLY_SCARF = '#f3e39a'

const CELL = 160
const FEET = { x: 80, y: 152 }
const SHEETS = {
  foes: { art: 'stage/foes.png', mask: 'stage/accents.png' },
  more: { art: 'stage/more.png', mask: 'stage/more-accents.png' },
}

const cell = (sheet: FoeCell['sheet'], row: number, size: number, shadow: number): FoeCell => ({ sheet, row, size, shadow })

const CELLS: Record<FoeKey, FoeCell> = {
  thoPhi: cell('foes', 0, 56, 13),
  soi: cell('foes', 1, 56, 16),
  cungThu: cell('foes', 2, 56, 13),
  traiChu: cell('foes', 3, 76, 22),
  suTuDa: cell('more', 0, 64, 19),
  chuongNut: cell('more', 1, 54, 13),
  moGo: cell('more', 2, 56, 13),
  hoaDangNuong: cell('more', 3, 80, 21),
  songSu0: cell('more', 4, 72, 19),
  songSu1: cell('more', 5, 72, 19),
  voDienTongSu: cell('more', 6, 88, 24),
  ally: cell('more', 7, 48, 12),
}

export const foeKey = (kind: ActorKind, twin: 0 | 1): FoeKey => (kind === 'songSu' ? `songSu${twin}` : kind)

export const foeCell = (key: FoeKey): FoeCell => CELLS[key]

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

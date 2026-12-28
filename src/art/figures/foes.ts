import type { EffectPainter, SpriteOptions } from '../effects/painter.ts'
import type { Point } from '../point.ts'

export type FoeKey =
  | 'thoPhi'
  | 'soi'
  | 'cungThu'
  | 'traiChu'
  | 'suTuDa'
  | 'chuongNut'
  | 'moGo'
  | 'hoaDangNuong'
  | 'songSu0'
  | 'songSu1'
  | 'voDienTongSu'

interface FoeCell {
  sheet: 'foes' | 'more'
  row: number
  artHeight: number
}

export const CELL = 160
export const FEET = { x: 80, y: 152 }
export const RUN_FRAMES = 6
export const FOE_FPS = 10
export const SHEETS = {
  foes: { art: 'stage/foes.png', mask: 'stage/accents.png' },
  more: { art: 'stage/more.png', mask: 'stage/more-accents.png' },
}

const COLUMNS = 6

const cell = (sheet: FoeCell['sheet'], row: number, artHeight: number): FoeCell => ({ sheet, row, artHeight })

const CELLS: Readonly<Record<FoeKey, FoeCell>> = {
  thoPhi: cell('foes', 0, 134),
  soi: cell('foes', 1, 74),
  cungThu: cell('foes', 2, 135),
  traiChu: cell('foes', 3, 135),
  suTuDa: cell('more', 0, 67),
  chuongNut: cell('more', 1, 133),
  moGo: cell('more', 2, 133),
  hoaDangNuong: cell('more', 3, 130),
  songSu0: cell('more', 4, 133),
  songSu1: cell('more', 5, 131),
  voDienTongSu: cell('more', 6, 137),
}

export interface FoeLook extends Pick<SpriteOptions, 'flip' | 'alpha' | 'angle'> {
  scarf: number
  height: number
}

export function paintFoe(painter: EffectPainter, key: FoeKey, column: number, feet: Point, { scarf, height, ...look }: FoeLook): void {
  const { sheet, row, artHeight } = CELLS[key]
  const frame = row * COLUMNS + column
  const options = { ...look, originY: FEET.y / CELL, scale: height / artHeight }
  painter.sprite(SHEETS[sheet].art, frame, feet.x, feet.y, options)
  painter.sprite(SHEETS[sheet].mask, frame, feet.x, feet.y, { ...options, tint: scarf })
}

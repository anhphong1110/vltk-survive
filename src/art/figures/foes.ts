import type { Point } from '../../sim/arena'
import type { ActorKind as SimActorKind } from '../../sim/enemies'
import type { EffectPainter, SpriteOptions } from '../effects/painter'

export type ActorKind = SimActorKind | 'ally'
export type FoeKey = Exclude<ActorKind, 'songSu'> | 'songSu0' | 'songSu1'

export interface FoeCell {
  sheet: 'foes' | 'more'
  row: number
  size: number
  shadow: number
  artHeight: number
}

export const CELL = 160
export const FEET = { x: 80, y: 152 }
export const RUN_FRAMES = 6
export const FOE_FPS = 10
export const ALLY_SCARF = '#f3e39a'
export const SHEETS = {
  foes: { art: 'stage/foes.png', mask: 'stage/accents.png' },
  more: { art: 'stage/more.png', mask: 'stage/more-accents.png' },
}

const COLUMNS = 6

const cell = (sheet: FoeCell['sheet'], row: number, size: number, shadow: number, artHeight: number): FoeCell =>
  ({ sheet, row, size, shadow, artHeight })

const CELLS: Record<FoeKey, FoeCell> = {
  thoPhi: cell('foes', 0, 56, 13, 134),
  soi: cell('foes', 1, 56, 16, 74),
  cungThu: cell('foes', 2, 56, 13, 135),
  traiChu: cell('foes', 3, 76, 22, 135),
  suTuDa: cell('more', 0, 64, 19, 67),
  chuongNut: cell('more', 1, 54, 13, 133),
  moGo: cell('more', 2, 56, 13, 133),
  hoaDangNuong: cell('more', 3, 80, 21, 130),
  songSu0: cell('more', 4, 72, 19, 133),
  songSu1: cell('more', 5, 72, 19, 131),
  voDienTongSu: cell('more', 6, 88, 24, 137),
  ally: cell('more', 7, 48, 12, 136),
}

export const foeKey = (kind: ActorKind, twin: number): FoeKey =>
  kind === 'songSu' ? (twin === 1 ? 'songSu1' : 'songSu0') : kind

export const foeCell = (key: FoeKey): FoeCell => CELLS[key]

export interface FoeLook extends Pick<SpriteOptions, 'flip' | 'alpha' | 'angle'> {
  scarf: number
  size?: number
}

export function paintFoe(painter: EffectPainter, key: FoeKey, column: number, feet: Point, { scarf, size, ...look }: FoeLook): void {
  const { sheet, row, size: natural } = CELLS[key]
  const frame = row * COLUMNS + column
  const options = { ...look, originY: FEET.y / CELL, scale: (size ?? natural) / CELL }
  painter.sprite(SHEETS[sheet].art, frame, feet.x, feet.y, options)
  painter.sprite(SHEETS[sheet].mask, frame, feet.x, feet.y, { ...options, tint: scarf })
}

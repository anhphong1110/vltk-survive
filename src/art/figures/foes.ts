import type { EffectPainter, SpriteOptions } from '../effects/painter.ts'
import frames from '../foes/frames.json'
import { STAND_IN_FOE, type FoeName } from '../foes/sheetFiles.ts'
import type { Point } from '../point.ts'
import { ownSheetFrames, windupFrames, type FoeFrame } from './sheetFrames.ts'

export type FoeMotion = 'idle' | 'windup' | 'hit' | 'run'

interface StageRow {
  sheet: 'foes' | 'more'
  row: number
  artHeight: number
}

export const CELL = 160
export const FEET = { x: 80, y: 152 }
export const FOE_FPS = 10
export const SHEETS = {
  foes: { art: 'stage/foes.png', mask: 'stage/accents.png' },
  more: { art: 'stage/more.png', mask: 'stage/more-accents.png' },
}

const COLUMNS = 6

const stage = (sheet: StageRow['sheet'], row: number, artHeight: number): StageRow => ({ sheet, row, artHeight })

const STAGE_ROWS: Readonly<Partial<Record<FoeName, StageRow>>> = {
  thoPhi: stage('foes', 0, 134),
  soi: stage('foes', 1, 74),
  cungThu: stage('foes', 2, 135),
  traiChu: stage('foes', 3, 135),
  hoaDangNuong: stage('more', 0, 130),
  songSu0: stage('more', 1, 133),
  songSu1: stage('more', 2, 131),
  voDienTongSu: stage('more', 3, 137),
}

const stageRunFrames = ({ sheet, row, artHeight }: StageRow): readonly FoeFrame[] =>
  Array.from({ length: COLUMNS }, (_, column) => ({
    sheet: SHEETS[sheet].art,
    mask: SHEETS[sheet].mask,
    frame: row * COLUMNS + column,
    originX: FEET.x / CELL,
    originY: FEET.y / CELL,
    artHeight,
  }))

function framesOf(name: FoeName) {
  const row = STAGE_ROWS[name]
  return { run: row ? stageRunFrames(row) : ownSheetFrames(name, 0, frames[name].run), windup: windupFrames(name) }
}

const FIGURES = Object.fromEntries(
  (Object.keys(frames) as FoeName[]).map((name) => [name, framesOf(name)]),
) as Readonly<Record<FoeName, ReturnType<typeof framesOf>>>

export const hasTwoWindups = (figure: FoeName): boolean => frames[figure].windup > 2

export function foeFrame(figure: FoeName, motion: FoeMotion, strideIndex: number, windup: number): FoeFrame {
  const { run, windup: raised } = FIGURES[figure]
  if (motion === 'windup') return raised[windup % raised.length]!
  return run[motion === 'run' ? strideIndex % run.length : 0]!
}

export function standingPicture(figure: FoeName) {
  const { sheet, mask } = foeFrame(figure, 'idle', 0, 0)
  const staged = STAGE_ROWS[figure]
  return staged
    ? { sheet, mask, cell: CELL, top: staged.row * CELL }
    : { sheet, mask, cell: frames[figure].cell, top: 0 }
}

export function unloadedFoeFrame(figure: FoeName, motion: FoeMotion, strideIndex: number, windup: number): FoeFrame {
  if (STAGE_ROWS[figure]) return foeFrame(figure, 'idle', 0, 0)
  return foeFrame(STAND_IN_FOE, motion, strideIndex, windup)
}

export interface FoeLook extends Pick<SpriteOptions, 'flip' | 'alpha' | 'angle'> {
  scarf: number
  height: number
}

const bodyOptions: SpriteOptions = {}
const maskOptions: SpriteOptions = {}

export function paintFoe(painter: EffectPainter, pose: FoeFrame, feet: Point, look: FoeLook): void {
  bodyOptions.flip = look.flip
  bodyOptions.alpha = look.alpha
  bodyOptions.angle = look.angle
  bodyOptions.originX = pose.originX
  bodyOptions.originY = pose.originY
  bodyOptions.scale = look.height / pose.artHeight
  painter.sprite(pose.sheet, pose.frame, feet.x, feet.y, bodyOptions)
  Object.assign(maskOptions, bodyOptions).tint = look.scarf
  painter.sprite(pose.mask, pose.frame, feet.x, feet.y, maskOptions)
}

import { flashAlpha, type EffectPainter } from '../../art/effects/painter.ts'
import { sheetFile, VFX_SHEETS, type SheetName, type VfxSheet } from '../../art/effects/vfxSheets.ts'
import type { Point } from '../../art/point.ts'
import type { GroundMatrix } from '../geometry/groundTransform.ts'
import { boundsOf, type Bounds } from '../geometry/telegraphShape.ts'
import type { Clip } from './clips.ts'

const LOOP_FADE_SECONDS = 0.12
const LOOP_FADE_LIFE_SHARE = 1 / 4

export interface SheetCue {
  sheet: SheetName
  // with follow, an offset from the followed body's feet
  at: Point
  radius: number
  lifeMs?: number
  delayMs?: number
  alpha?: number
  tint?: number
  angle?: number
  mirror?: boolean
  ground?: boolean
  matrix?: GroundMatrix
  follow?: 'hero' | number
  extra?: boolean
}

export interface SheetClip extends Clip {
  sheet: SheetName
  scale: number
  originX: number
  matrix?: GroundMatrix
}

export const isSheetClip = (clip: Clip): clip is SheetClip => 'sheet' in clip

const onePassMs = ({ frames, fps }: VfxSheet) => (frames * 1000) / fps

function sheetPosition(sheet: SheetName, ageMs: number, lifeMs = onePassMs(VFX_SHEETS[sheet])): number {
  const { loop, fps, frames } = VFX_SHEETS[sheet]
  if (loop) return ((ageMs * fps) / 1000) % frames
  return Math.min(ageMs / lifeMs, 0.9999) * frames
}

export function sheetFrame(sheet: SheetName, ageMs: number, lifeMs?: number): number {
  return Math.floor(sheetPosition(sheet, ageMs, lifeMs))
}

export function sheetClip(cue: SheetCue): Clip {
  const { sheet, radius, mirror = false, follow } = cue
  const art = VFX_SHEETS[sheet]
  const { width, height, frames, footX, footY, soft } = art
  const scale = radius / art.radius
  const clip: SheetClip = {
    sheet,
    book: { key: sheetFile(sheet), width, height, frames, footX, footY, first: 0, soft },
    at: cue.at,
    width: width * scale,
    height: height * scale,
    scale,
    originX: mirror ? 1 - footX : footX,
    flip: mirror,
    life: (cue.lifeMs ?? onePassMs(art)) / 1000,
    delay: (cue.delayMs ?? 0) / 1000,
    layer: cue.ground ? 'ground' : 'air',
    angle: art.rotate ? cue.angle : 0,
    alpha: cue.alpha,
    tint: cue.tint,
    matrix: cue.matrix,
    follow: follow === 'hero' ? true : follow,
    extra: cue.extra,
  }
  return clip
}

function turned({ x, y }: Point, angle: number): Point {
  return { x: x * Math.cos(angle) - y * Math.sin(angle), y: x * Math.sin(angle) + y * Math.cos(angle) }
}

function onCanvas(local: Point, angle: number, matrix?: GroundMatrix): Point {
  if (!matrix) return turned(local, angle)
  const tilted = turned(local, angle + matrix.tilt)
  return turned({ x: tilted.x * matrix.scaleX, y: tilted.y * matrix.scaleY }, matrix.spin)
}

export function sheetBounds({ at, width, height, originX, book, angle = 0, matrix }: SheetClip): Bounds {
  const corners = [-originX, 1 - originX].flatMap((across) =>
    [-book.footY, 1 - book.footY].map((down) => {
      const corner = onCanvas({ x: across * width, y: down * height }, angle, matrix)
      return { x: at.x + corner.x, y: at.y + corner.y }
    }),
  )
  return boundsOf([corners])
}

export function paintSheetClip(painter: EffectPainter, clip: SheetClip, age: number, reduceFlash: boolean): void {
  const { sheet, book, at, life, scale, originX, angle, alpha = 1, tint, flip, matrix, still } = clip
  const { loop, soft, frames } = VFX_SHEETS[sheet]
  const position = still ? Math.floor(frames / 2) : sheetPosition(sheet, age * 1000, life * 1000)
  const frame = Math.floor(position)
  const fadeSeconds = Math.min(LOOP_FADE_SECONDS, life * LOOP_FADE_LIFE_SHARE)
  const strength = flashAlpha(loop ? alpha * Math.min(1, (life - age) / fadeSeconds) : alpha, reduceFlash)
  const draw = (index: number, share: number) =>
    painter.sprite(book.key, index, at.x, at.y, {
      scale, originX, originY: book.footY, angle, alpha: strength * share, tint, flip, matrix,
    })
  draw(frame, 1)
  const next = loop ? (frame + 1) % frames : frame + 1
  if (soft && position > frame && next < frames) draw(next, position - frame)
}

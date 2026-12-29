import { flashAlpha, type EffectPainter, type GroundMatrix } from '../../art/effects/painter.ts'
import { sheetFile, VFX_SHEETS, type SheetName, type VfxSheet } from '../../art/effects/vfxSheets.ts'
import type { Point } from '../../art/point.ts'
import { rectBounds, turned } from '../geometry/rectBounds.ts'
import type { Bounds } from '../geometry/telegraphShape.ts'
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
  fallback?: Point
  phaseMs?: number
  extra?: boolean
  fade?: boolean
  wedge?: number
}

export interface SheetClip extends Clip {
  sheet: SheetName
  scale: number
  originX: number
  matrix?: GroundMatrix
  phase?: number
  fade?: boolean
  wedge?: number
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

export function sheetClip(cue: SheetCue): SheetClip {
  const { sheet, radius, mirror = false, follow } = cue
  const art = VFX_SHEETS[sheet]
  const { width, height, frames, footX, footY, soft } = art
  const scale = radius / art.radius
  return {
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
    fallback: cue.fallback,
    phase: cue.phaseMs ? cue.phaseMs / 1000 : undefined,
    extra: cue.extra,
    fade: cue.fade,
    wedge: cue.wedge,
  }
}

function onCanvas(local: Point, angle: number, matrix?: GroundMatrix): Point {
  if (!matrix) return turned(local, angle)
  const tilted = turned(local, angle + matrix.tilt)
  return turned({ x: tilted.x * matrix.scaleX, y: tilted.y * matrix.scaleY }, matrix.spin)
}

function movedAt({ at, travel, life }: SheetClip, age: number): Point {
  if (!travel) return at
  const share = Math.min(1, age / life)
  return { x: at.x + travel.x * share, y: at.y + travel.y * share }
}

export function sheetBounds(clip: SheetClip, age: number): Bounds {
  const { width, height, originX, book, angle = 0, matrix } = clip
  const pivot = { x: originX, y: book.footY }
  return rectBounds(movedAt(clip, age), { width, height }, pivot, (corner) => onCanvas(corner, angle, matrix))
}

export function paintSheetClip(painter: EffectPainter, clip: SheetClip, age: number, reduceFlash: boolean): void {
  const { sheet, book, life, scale, originX, angle, alpha = 1, tint, flip, matrix, still, phase = 0, fade, wedge } = clip
  const at = movedAt(clip, age)
  const { loop, soft, frames } = VFX_SHEETS[sheet]
  const position = still ? Math.floor(frames / 2) : sheetPosition(sheet, (age + phase) * 1000, life * 1000)
  const frame = Math.floor(position)
  const fadeSeconds = Math.min(LOOP_FADE_SECONDS, life * LOOP_FADE_LIFE_SHARE)
  const tail = fade ? 1 - age / life : loop ? Math.min(1, (life - age) / fadeSeconds) : 1
  const strength = flashAlpha(alpha * tail, reduceFlash)
  const draw = (index: number, share: number) =>
    painter.sprite(book.key, index, at.x, at.y, {
      scale, originX, originY: book.footY, angle, alpha: strength * share, tint, flip, matrix, wedge,
    })
  draw(frame, 1)
  const next = loop ? (frame + 1) % frames : frame + 1
  if (soft && position > frame && next < frames) draw(next, position - frame)
}

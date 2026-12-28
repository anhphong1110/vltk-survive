import { BOOKS, type Flipbook } from '../../art/effects/flipbook.ts'
import { flashAlpha, type EffectPainter } from '../../art/effects/painter.ts'
import type { BookName } from '../../art/manifest.ts'
import type { Point } from '../../art/point.ts'
import { DEPTH_SCALE, toStage } from '../../shell/groundProjection.ts'
import type { Bounds } from '../geometry/telegraphShape.ts'
import type { BattleLayers } from '../layers.ts'
import type { GroundArea } from './effectTypes.ts'
import { isSheetClip, paintSheetClip, sheetBounds } from './sheetClips.ts'

export interface Clip {
  book: Flipbook
  at: Point
  width: number
  height: number
  life: number
  layer?: 'ground' | 'air'
  delay?: number
  angle?: number
  from?: number
  fps?: number
  reverse?: boolean
  travel?: Point
  follow?: boolean | number
  still?: boolean
  extra?: boolean
  glow?: number
  alpha?: number
  tint?: number
  flip?: boolean
}

interface ClipPainters {
  ground: EffectPainter
  air: EffectPainter
  groundGlow: EffectPainter
  airGlow: EffectPainter
}

const PUNCH_SHARE = 0.22
const FADE_SHARE = 0.28
const LOOP_FADE_IN = 0.08
const DEFAULT_GLOW = 0.22

const PAINTED_FOOTPRINTS: Partial<Record<BookName, { width: number; height: number }>> = {
  gust: { width: 352, height: 256 },
  array: { width: 360, height: 258 },
  arrayJade: { width: 360, height: 258 },
}

export const sized = (book: Flipbook, width: number) => ({ book, width, height: (width * book.height) / book.width })

export function groundClip(book: BookName, area: GroundArea): Pick<Clip, 'book' | 'width' | 'height' | 'at'> {
  const art = BOOKS[book]
  const painted = PAINTED_FOOTPRINTS[book] ?? art
  return {
    book: art,
    width: (area.radius * 2 * art.width) / painted.width,
    height: (area.radius * 2 * DEPTH_SCALE * art.height) / painted.height,
    at: toStage(area.x, area.z),
  }
}

function punched(from: number, progress: number): number {
  const left = Math.min(1, progress / PUNCH_SHARE) - 1
  return from + (1 - from) * (1 + 2.7 * left ** 3 + 1.7 * left ** 2)
}

function placed({ book, at, width, height, life, travel, from = 1 }: Clip, age: number) {
  const progress = age / life
  const scale = punched(from, progress)
  const eased = 1 - (1 - progress) ** 2
  return {
    x: at.x + (travel?.x ?? 0) * eased + (0.5 - book.footX) * width * scale,
    y: at.y + (travel?.y ?? 0) * eased,
    width: width * scale,
    height: height * scale,
  }
}

function clipBounds(clip: Clip, age: number): Bounds {
  const { x, y, width, height } = placed(clip, age)
  const { footY } = clip.book
  const cos = Math.cos(clip.angle ?? 0)
  const sin = Math.sin(clip.angle ?? 0)
  const corners = [-0.5, 0.5].flatMap((across) =>
    [-footY, 1 - footY].map((down) => ({
      x: x + across * width * cos - down * height * sin,
      y: y + across * width * sin + down * height * cos,
    })),
  )
  const xs = corners.map((corner) => corner.x)
  const ys = corners.map((corner) => corner.y)
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) }
}

const overlaps = (a: Bounds, b: Bounds) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

function frameAt({ book, fps, reverse, life }: Clip, age: number): number {
  const share = fps ? ((age * fps) / book.frames) % 1 : Math.min(age / life, 0.9999)
  return (reverse ? 0.9999 - share : share) * book.frames
}

function paintClip(painters: ClipPainters, clip: Clip, age: number, reduceFlash: boolean): void {
  const { book, life, layer = 'air', angle = 0, fps, glow = DEFAULT_GLOW, alpha = 1, tint, flip } = clip
  const { x, y, width, height } = placed(clip, age)
  const strength = flashAlpha(
    alpha * Math.min(1, (1 - age / life) / FADE_SHARE) * (fps ? Math.min(1, age / LOOP_FADE_IN) : 1),
    reduceFlash,
  )
  const shown = frameAt(clip, age)
  const frame = Math.floor(shown)
  const draw = (painter: EffectPainter, index: number, share: number) =>
    painter.sprite(book.key, book.first + index, x, y, {
      width, height, angle, originY: book.footY, alpha: strength * share, tint, flip,
    })
  draw(painters[layer], frame, 1)
  const next = fps ? (frame + 1) % book.frames : frame + 1
  if (book.soft && !clip.reverse && next < book.frames) draw(painters[layer], next, shown - frame)
  if (glow > 0 && !reduceFlash) draw(painters[`${layer}Glow`], frame, glow)
}

export function paintBattleClip(
  layers: BattleLayers,
  clip: Clip,
  age: number,
  warnings: readonly Bounds[],
  reduceFlash: boolean,
): void {
  if (age < 0 || age >= clip.life) return
  const sheet = isSheetClip(clip) ? clip : null
  const bounds = sheet ? sheetBounds(sheet) : clipBounds(clip, age)
  const covering = warnings.some((warning) => overlaps(bounds, warning))
  const painters = {
    ground: layers.groundEffects,
    groundGlow: layers.groundGlow,
    air: covering ? layers.airUnderWarnings : layers.air,
    airGlow: covering ? layers.airGlowUnderWarnings : layers.airGlow,
  }
  if (sheet) paintSheetClip(painters[sheet.layer ?? 'air'], sheet, age, reduceFlash)
  else paintClip(painters, clip, age, reduceFlash)
}

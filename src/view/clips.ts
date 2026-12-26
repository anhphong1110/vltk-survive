import type { Flipbook } from '../art/effects/flipbook'
import { dimmed } from '../art/effects/density'
import { flashAlpha, type EffectPainter } from '../art/effects/painter'
import type { Point } from '../sim/arena'

export interface SpellLayers {
  ground: EffectPainter
  air: EffectPainter
  groundGlow: EffectPainter
  airGlow: EffectPainter
}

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
  follow?: boolean
  extra?: boolean
  glow?: number
  alpha?: number
  tint?: number
  flip?: boolean
}

const PUNCH_SHARE = 0.22
const FADE_SHARE = 0.28
const LOOP_FADE_IN = 0.08
const DEFAULT_GLOW = 0.22

export const dimmedLayers = (layers: SpellLayers, share: number): SpellLayers => ({
  ground: dimmed(layers.ground, share),
  air: dimmed(layers.air, share),
  groundGlow: dimmed(layers.groundGlow, share),
  airGlow: dimmed(layers.airGlow, share),
})

export const sized = (book: Flipbook, width: number) => ({ book, width, height: (width * book.height) / book.width })

function punched(from: number, progress: number): number {
  const left = Math.min(1, progress / PUNCH_SHARE) - 1
  return from + (1 - from) * (1 + 2.7 * left ** 3 + 1.7 * left ** 2)
}

function frameAt({ book, fps, reverse, life }: Clip, age: number): number {
  const share = fps ? ((age * fps) / book.frames) % 1 : Math.min(age / life, 0.9999)
  return (reverse ? 0.9999 - share : share) * book.frames
}

export function paintClip(layers: SpellLayers, clip: Clip, age: number, reduceFlash: boolean): void {
  const { book, at, life, layer = 'air', angle = 0, from = 1, fps, travel, glow = DEFAULT_GLOW, alpha = 1, tint, flip } = clip
  if (age < 0 || age >= life) return
  const progress = age / life
  const scale = punched(from, progress)
  const width = clip.width * scale
  const eased = 1 - (1 - progress) ** 2
  const x = at.x + (travel?.x ?? 0) * eased + (0.5 - book.footX) * width
  const y = at.y + (travel?.y ?? 0) * eased
  const strength = flashAlpha(
    alpha * Math.min(1, (1 - progress) / FADE_SHARE) * (fps ? Math.min(1, age / LOOP_FADE_IN) : 1),
    reduceFlash,
  )
  const shown = frameAt(clip, age)
  const frame = Math.floor(shown)
  const draw = (painter: EffectPainter, index: number, share: number) =>
    painter.sprite(book.key, book.first + index, x, y, {
      width, height: clip.height * scale, angle, originY: book.footY, alpha: strength * share, tint, flip,
    })
  draw(layers[layer], frame, 1)
  const next = fps ? (frame + 1) % book.frames : frame + 1
  if (book.soft && !clip.reverse && next < book.frames) draw(layers[layer], next, shown - frame)
  if (glow > 0 && !reduceFlash) draw(layers[`${layer}Glow`], frame, glow)
}

import type { Point } from '../../sim/arena'
import { TURN, circle, glow, highlight, rays, type EffectArt, type EffectFrame } from './frame'
import { flashAlpha, noise, type EffectPainter } from './painter'

export const BLAST_LIFE = 0.35
export const MARK_LIFE = 0.25

export const drawExplosion: EffectArt = (painter, frame, reduceFlash) => {
  const { x, y, radius, color, age, seed } = frame
  const fade = Math.max(0, 1 - age / BLAST_LIFE)
  const grow = radius * (0.4 + 0.6 * Math.min(1, age / 0.08))
  circle(painter, 'disc', x, y, grow, color, flashAlpha(0.35 * fade, reduceFlash))
  glow(painter, x, y, radius * 2, color, 0.8 * fade, reduceFlash)
  circle(painter, 'ring', x, y, grow, color, flashAlpha(fade, reduceFlash))
  rays(painter, frame, 8, grow * 0.4, grow * 0.95, 5, noise(seed, 2) * TURN, flashAlpha(fade, reduceFlash), color)
}

export const drawFlashRing: EffectArt = (painter, { x, y, radius, color, age }, reduceFlash) => {
  const progress = age / MARK_LIFE
  const alpha = flashAlpha(1 - progress, reduceFlash)
  glow(painter, x, y, radius * 2, color, 0.5 * (1 - progress), reduceFlash)
  circle(painter, 'ring', x, y, radius * (0.4 + 0.6 * progress), color, alpha)
}

export const drawCastMark: EffectArt = (painter, { x, y, color, glyph, age }, reduceFlash) => {
  const fade = 1 - age / MARK_LIFE
  glow(painter, x, y - 6, 34, color, 0.55 * fade, reduceFlash)
  painter.draw(glyph, x, y - 26 - age * 30, 14, 14, highlight(color), flashAlpha(fade, reduceFlash))
}

export function drawSlash(painter: EffectPainter, from: Point, to: Point, width: number, { color, age }: EffectFrame, reduceFlash: boolean): void {
  const fade = 1 - age / MARK_LIFE
  painter.line(from, to, width, color, flashAlpha(0.8 * fade, reduceFlash))
  painter.line(from, to, width * 0.3, highlight(color), flashAlpha(fade, reduceFlash))
}

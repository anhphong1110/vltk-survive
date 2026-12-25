import type { Level3Effect } from '../../data/types'
import type { Form } from '../../rules/form'
import type { Point, Rect } from '../../sim/arena'
import type { Glyph } from './glyphs'
import { flashAlpha, type EffectPainter } from './painter'

export interface EffectFrame {
  x: number
  y: number
  radius: number
  form: Form
  color: number
  glyph: Glyph
  trait: Level3Effect
  age: number
  seed: number
  heading: number
  count: number
  points: readonly Point[]
  view: Rect
  lean: boolean
  particles: number
  missed: boolean
  lit: readonly number[]
}

export type EffectArt = (painter: EffectPainter, frame: EffectFrame, reduceFlash: boolean) => void

export const TURN = Math.PI * 2

export function emptyFrame(): EffectFrame {
  return {
    x: 0, y: 0, radius: 0, form: 1, color: 0, glyph: 'flame', trait: 'burn',
    age: 0, seed: 0, heading: 0, count: 1, points: [], view: { x: 0, y: 0, w: 0, h: 0 }, lean: false,
    particles: 1, missed: false, lit: [],
  }
}

export function highlight(color: number): number {
  const lighten = (shift: number) => {
    const channel = (color >> shift) & 255
    return Math.round(channel + (255 - channel) * 0.6) << shift
  }
  return lighten(16) | lighten(8) | lighten(0)
}

export const glyphSize = (radius: number) => Math.min(18, Math.max(6, radius * 0.35))

const CROWDED_POINTS = 3

export const isCrowded = ({ points }: EffectFrame) => points.length > CROWDED_POINTS

export const phase = (age: number, period: number) => (age % period) / period

export function orbiting(
  painter: EffectPainter,
  frame: EffectFrame,
  glyph: Glyph,
  bearing: number,
  distance: number,
  size: number,
  alpha: number,
  angle = bearing,
): void {
  const x = frame.x + Math.cos(bearing) * distance
  const y = frame.y + Math.sin(bearing) * distance
  painter.draw(glyph, x, y, size, size, frame.color, alpha, angle)
}

export function glow(painter: EffectPainter, x: number, y: number, size: number, color: number, alpha: number, reduceFlash: boolean): void {
  painter.draw('glow', x, y, size, size, color, flashAlpha(alpha, reduceFlash))
}

export function circle(painter: EffectPainter, shape: 'disc' | 'ring' | 'halo', x: number, y: number, radius: number, color: number, alpha: number): void {
  painter.draw(shape, x, y, radius * 2, radius * 2, color, alpha)
}

export function rays(painter: EffectPainter, frame: EffectFrame, count: number, inner: number, outer: number, width: number, turn: number, alpha: number, color = highlight(frame.color)): void {
  const middle = (inner + outer) / 2
  for (let ray = 0; ray < count; ray++) {
    const angle = turn + (ray / count) * TURN
    painter.draw('diamond', frame.x + Math.cos(angle) * middle, frame.y + Math.sin(angle) * middle, outer - inner, width, color, alpha, angle)
  }
}

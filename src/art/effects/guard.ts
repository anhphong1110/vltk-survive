import { TURN, circle, glow, highlight, orbiting, type EffectArt } from './frame'
import { drawLevelLayers } from './layers'
import { flashAlpha } from './painter'

export const BLOCK_LIFE = 0.3

const CHARGE_SIZE = 11

export const drawGuard: EffectArt = (painter, frame, reduceFlash) => {
  const { x, y, radius, color, glyph, age, count, level } = frame
  circle(painter, 'ring', x, y, radius, color, flashAlpha(0.8, reduceFlash))
  glow(painter, x, y, radius * 2, color, 0.25, reduceFlash)
  if (level >= 2) circle(painter, 'ring', x, y, radius * 0.7, highlight(color), flashAlpha(0.5, reduceFlash))
  for (let charge = 0; charge < count; charge++) {
    const bearing = age * 2 + (charge / count) * TURN
    orbiting(painter, frame, glyph, bearing, radius - CHARGE_SIZE / 2, CHARGE_SIZE, 1, 0)
  }
  drawLevelLayers(painter, frame, reduceFlash)
}

export const drawBlock: EffectArt = (painter, frame, reduceFlash) => {
  const { x, y, radius, color, glyph, age, level } = frame
  const fade = Math.max(0, 1 - age / BLOCK_LIFE)
  glow(painter, x, y, radius * 2, color, 0.6 * fade, reduceFlash)
  circle(painter, 'ring', x, y, radius * (0.5 + 0.5 * Math.min(1, age / 0.1)), color, flashAlpha(fade, reduceFlash))
  const count = level >= 2 ? 6 : 4
  const size = Math.min(16, radius * 0.6)
  for (let index = 0; index < count; index++) {
    orbiting(painter, frame, glyph, (index / count) * TURN, radius - size / 2, size, fade, 0)
  }
  drawLevelLayers(painter, frame, reduceFlash)
}

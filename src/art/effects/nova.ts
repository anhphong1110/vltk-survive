import { TURN, circle, glow, highlight, orbiting, type EffectArt } from './frame'
import { drawLevelLayers } from './layers'
import { flashAlpha } from './painter'

export const NOVA_LIFE = 0.4
const SPREAD_TIME = 0.12

export const drawNova: EffectArt = (painter, frame, reduceFlash) => {
  const { x, y, radius, level, color, glyph, age } = frame
  const fade = Math.max(0, 1 - age / NOVA_LIFE)
  const reach = radius * (0.35 + 0.65 * Math.min(1, age / SPREAD_TIME))
  circle(painter, 'disc', x, y, radius, color, flashAlpha(0.14 * fade, reduceFlash))
  glow(painter, x, y, reach * 2, color, 0.5 * fade, reduceFlash)
  circle(painter, 'ring', x, y, reach, color, flashAlpha(fade, reduceFlash))
  if (level >= 2) circle(painter, 'ring', x, y, reach * 0.7, highlight(color), flashAlpha(0.8 * fade, reduceFlash))
  const count = level >= 2 ? 12 : 8
  const size = Math.min(30, radius * 0.26)
  for (let index = 0; index < count; index++) {
    orbiting(painter, frame, glyph, (index / count) * TURN + age, reach - size / 2, size, Math.min(1, fade * 1.6))
  }
  drawLevelLayers(painter, frame, reduceFlash)
}

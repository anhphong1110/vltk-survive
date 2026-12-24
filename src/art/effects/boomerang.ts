import { circle, glow, highlight, type EffectArt } from './frame'
import { drawLevelLayers } from './layers'
import { flashAlpha } from './painter'

const SPIN = 18
const GHOST_LAG = 0.55

export const drawBoomerang: EffectArt = (painter, frame, reduceFlash) => {
  const { x, y, radius, level, color, glyph, age } = frame
  const spin = age * SPIN
  glow(painter, x, y, radius * 2, color, 0.55, reduceFlash)
  const ghosts = level >= 2 ? 3 : 2
  for (let ghost = ghosts; ghost >= 1; ghost--) {
    painter.draw(glyph, x, y, radius * 2, radius * 2, color, 0.45 / ghost, spin - ghost * GHOST_LAG)
  }
  painter.draw(glyph, x, y, radius * 2, radius * 2, color, 1, spin)
  if (level >= 2) circle(painter, 'ring', x, y, radius, highlight(color), flashAlpha(0.6, reduceFlash))
  drawLevelLayers(painter, frame, reduceFlash)
}

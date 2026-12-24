import { TURN, circle, glow, highlight, orbiting, type EffectArt } from './frame'
import { drawLevelLayers } from './layers'
import { flashAlpha } from './painter'

export const drawOrbitBlades: EffectArt = (painter, frame, reduceFlash) => {
  const { x, y, radius, color, glyph, heading, count, level } = frame
  circle(painter, 'ring', x, y, radius, color, flashAlpha(0.3, reduceFlash))
  if (level >= 2) circle(painter, 'ring', x, y, radius * 0.6, highlight(color), flashAlpha(0.25, reduceFlash))
  const size = Math.min(30, radius * 0.36)
  const trails = level >= 2 ? 4 : 3
  for (let blade = 0; blade < count; blade++) {
    const bearing = heading + (blade / count) * TURN
    painter.line(frame, { x: x + Math.cos(bearing) * (radius - size), y: y + Math.sin(bearing) * (radius - size) }, 3, color, flashAlpha(0.5, reduceFlash))
    for (let trail = trails - 1; trail >= 0; trail--) {
      const lagged = bearing - trail * 0.2
      orbiting(painter, frame, glyph, lagged, radius - size / 2, size * (1 - trail * 0.12), 1 - trail * 0.27, lagged + Math.PI / 2)
    }
    glow(painter, x + Math.cos(bearing) * (radius - size / 2), y + Math.sin(bearing) * (radius - size / 2), size, color, 0.45, reduceFlash)
  }
  drawLevelLayers(painter, frame, reduceFlash)
}

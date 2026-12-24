import { TURN, circle, glow, highlight, orbiting, phase, type EffectArt, type EffectFrame } from './frame'
import { drawLevelLayers } from './layers'
import { flashAlpha, noise, type EffectPainter } from './painter'

const SHIMMER = 0.9

export const drawZone: EffectArt = (painter, frame, reduceFlash) => {
  const { x, y, radius, color, glyph, age, level } = frame
  circle(painter, 'disc', x, y, radius, color, flashAlpha(0.16, reduceFlash))
  glow(painter, x, y, radius * 2, color, 0.2 + 0.08 * Math.sin(age * 5), reduceFlash)
  circle(painter, 'ring', x, y, radius, color, flashAlpha(0.8, reduceFlash))
  if (level >= 2) circle(painter, 'ring', x, y, radius * 0.62, highlight(color), flashAlpha(0.45, reduceFlash))
  if (glyph === 'ember') drawFireRing(painter, frame, reduceFlash)
  else drawScatter(painter, frame, reduceFlash)
  drawLevelLayers(painter, frame, reduceFlash)
}

function drawScatter(painter: EffectPainter, frame: EffectFrame, reduceFlash: boolean): void {
  const { radius, color, glyph, age, seed, level } = frame
  const count = level >= 2 ? 10 : 6
  const size = Math.min(22, radius * 0.4)
  for (let index = 0; index < count; index++) {
    const bearing = ((index + noise(seed, index) * 0.6) / count) * TURN
    const distance = (radius - size / 2) * Math.sqrt(noise(seed, index + 20))
    const beat = phase(age + noise(seed, index + 40) * SHIMMER, SHIMMER)
    const swell = size * (0.7 + 0.3 * Math.sin(beat * Math.PI))
    const alpha = 0.45 + 0.5 * Math.sin(beat * Math.PI)
    painter.draw(glyph, frame.x + Math.cos(bearing) * distance, frame.y + Math.sin(bearing) * distance, swell, swell, color, flashAlpha(alpha, reduceFlash))
  }
}

function drawFireRing(painter: EffectPainter, frame: EffectFrame, reduceFlash: boolean): void {
  const { radius, age, level, glyph } = frame
  const count = level >= 2 ? 14 : 10
  const size = Math.min(22, radius * 0.3)
  for (let index = 0; index < count; index++) {
    const bearing = (index / count) * TURN + age * 2
    orbiting(painter, frame, glyph, bearing, radius - size / 2, size, flashAlpha(0.9, reduceFlash), 0)
  }
}

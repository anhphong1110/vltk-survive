import { glow, highlight, type EffectArt, type EffectFrame } from './frame'
import { drawLevelLayers } from './layers'
import { flashAlpha, type EffectPainter } from './painter'

export const drawProjectile: EffectArt = (painter, frame, reduceFlash) => {
  const { x, y, radius, level, color, glyph, heading } = frame
  glow(painter, x, y, radius * 2, color, 0.6, reduceFlash)
  drawTrail(painter, frame, 0, radius, radius * 0.7, reduceFlash)
  if (level >= 2) {
    for (const side of [-0.45, 0.45]) drawTrail(painter, frame, side * radius, radius * 0.6, radius * 0.25, reduceFlash)
  }
  if (glyph === 'snake') drawCoils(painter, frame)
  const size = glyph === 'snake' ? radius * 1.3 : radius * 2
  painter.draw(glyph, x, y, size, size, color, 1, heading)
  drawLevelLayers(painter, frame, reduceFlash)
}

function drawTrail(painter: EffectPainter, { x, y, color, heading }: EffectFrame, offset: number, length: number, width: number, reduceFlash: boolean): void {
  const back = length / 2
  const cos = Math.cos(heading)
  const sin = Math.sin(heading)
  painter.draw('diamond', x - cos * back - sin * offset, y - sin * back + cos * offset, length, width, highlight(color), flashAlpha(0.6, reduceFlash), heading)
}

function drawCoils(painter: EffectPainter, { x, y, radius, color, heading, age }: EffectFrame): void {
  const cos = Math.cos(heading)
  const sin = Math.sin(heading)
  for (let coil = 1; coil <= 3; coil++) {
    const back = coil * radius * 0.24
    const sway = Math.sin(age * 16 - coil * 1.4) * radius * 0.2
    const size = radius * (0.62 - coil * 0.08)
    painter.draw('flame', x - cos * back - sin * sway, y - sin * back + cos * sway, size, size, color, 1 - coil * 0.15, heading - Math.PI / 2)
  }
}

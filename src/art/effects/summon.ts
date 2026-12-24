import { TURN, circle, glow, highlight, orbiting, rays, type EffectArt, type EffectFrame } from './frame'
import { drawBurstLayer, drawLevelLayers, drawTrait } from './layers'
import { flashAlpha, type EffectPainter } from './painter'

export const POUNCE_LIFE = 0.3

const BODY = 26
const TREE = 46

const facesLeft = (heading: number) => Math.cos(heading) < 0

export const drawSummoned: EffectArt = (painter, frame, reduceFlash) => {
  if (frame.glyph === 'tree') drawTree(painter, frame, reduceFlash)
  else if (frame.glyph === 'bee') drawSwarm(painter, frame, reduceFlash)
  else drawBeast(painter, frame, reduceFlash)
}

function drawBeast(painter: EffectPainter, frame: EffectFrame, reduceFlash: boolean): void {
  const { x, y, radius, color, glyph, heading, age, level } = frame
  const size = Math.min(BODY, radius * 1.4)
  const facingLeft = facesLeft(heading)
  const beat = Math.sin(age * 12)
  const height = glyph === 'eagle' ? size * (0.75 + 0.25 * beat) : size
  glow(painter, x, y, size * 1.5, color, 0.45, reduceFlash)
  painter.draw(glyph, x, y, facingLeft ? -size : size, height, color, 1, glyph === 'eagle' ? beat * 0.12 : facingLeft ? beat * 0.08 - 0.1 : beat * 0.08 + 0.1)
  painter.draw('diamond', x + (facingLeft ? -1 : 1) * size * 0.3, y - size * 0.2, 4, 4, highlight(color), 1)
  drawRank(painter, { ...frame, radius: Math.min(radius, 22), level }, reduceFlash)
}

function drawSwarm(painter: EffectPainter, frame: EffectFrame, reduceFlash: boolean): void {
  const { x, y, radius, color, glyph, age, seed } = frame
  glow(painter, x, y, radius * 2, color, 0.3, reduceFlash)
  for (let bee = 0; bee < 2; bee++) {
    const angle = age * 7 + bee * 3.1 + seed
    painter.draw(glyph, x + Math.cos(angle) * radius * 0.45, y + Math.sin(angle * 1.7) * radius * 0.45, 9, 9, color, 1, Math.sin(angle) * 0.5)
  }
  drawRank(painter, frame, reduceFlash)
}

function drawRank(painter: EffectPainter, frame: EffectFrame, reduceFlash: boolean): void {
  const { age, level, radius, color } = frame
  if (level >= 2) {
    for (let mote = 0; mote < 2; mote++) {
      const angle = age * 4 + mote * Math.PI
      painter.draw('diamond', frame.x + Math.cos(angle) * (radius - 3), frame.y + Math.sin(angle) * (radius - 3), 5, 5, highlight(color), flashAlpha(1, reduceFlash))
    }
  }
  drawTrait(painter, frame, reduceFlash)
  drawBurstLayer(painter, frame, reduceFlash)
}

function drawTree(painter: EffectPainter, frame: EffectFrame, reduceFlash: boolean): void {
  const { x, y, radius, color, glyph, age, level } = frame
  circle(painter, 'disc', x, y, radius, color, flashAlpha(0.09, reduceFlash))
  circle(painter, 'ring', x, y, radius, color, flashAlpha(0.6, reduceFlash))
  glow(painter, x, y - 10, TREE * 1.6, color, 0.5 + 0.15 * Math.sin(age * 3), reduceFlash)
  painter.draw(glyph, x, y - 12, TREE, TREE, color, 1)
  const motes = level >= 2 ? 8 : 5
  for (let mote = 0; mote < motes; mote++) {
    const bearing = (mote / motes) * TURN - age * 0.8
    orbiting(painter, frame, 'leaf', bearing, radius - 6, 9, flashAlpha(0.8, reduceFlash))
  }
  drawLevelLayers(painter, frame, reduceFlash)
}

export const drawPounce: EffectArt = (painter, frame, reduceFlash) => {
  const { x, y, radius, color, glyph, age, level, points, heading } = frame
  const fade = Math.max(0, 1 - age / POUNCE_LIFE)
  const [from] = points
  if (from && (from.x !== x || from.y !== y)) painter.line(from, frame, level >= 3 ? 9 : 4, color, flashAlpha(0.7 * fade, reduceFlash))
  glow(painter, x, y, radius * 2, color, 0.6 * fade, reduceFlash)
  circle(painter, 'ring', x, y, radius * (0.6 + 0.4 * Math.min(1, age / 0.08)), color, flashAlpha(fade, reduceFlash))
  rays(painter, frame, level >= 2 ? 5 : 3, radius * 0.2, radius * 0.9, Math.max(2, radius * 0.1), -0.9, flashAlpha(fade, reduceFlash))
  const body = Math.min(BODY, radius * 1.4)
  painter.draw(glyph, x, y, facesLeft(heading) ? -body : body, body, color, fade)
  drawLevelLayers(painter, frame, reduceFlash)
}

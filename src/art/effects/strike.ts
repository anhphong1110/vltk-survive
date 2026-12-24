import { TURN, circle, glow, highlight, isCrowded, rays, type EffectArt, type EffectFrame } from './frame'
import type { Glyph } from './glyphs'
import { drawLevelLayers } from './layers'
import { jaggedPath } from './lightning'
import { flashAlpha, noise, type EffectPainter } from './painter'

export const STRIKE_ART_LIFE = 0.45

const FALL_TIME = 0.1
const FALL_HEIGHT = 110
const SKY_BOLT_HEIGHT = 70

interface Falling {
  angle: number
  copies: number
  extra: number
  size: number
  height: number
}

const HEAVY: Falling = { angle: 0, copies: 1, extra: 0, size: 1.1, height: FALL_HEIGHT }
const RISING: Falling = { ...HEAVY, height: -24, size: 1.2 }

const FALLING: Partial<Record<Glyph, Falling>> = {
  hammer: HEAVY,
  blade: { angle: (Math.PI * 3) / 4, copies: 3, extra: 2, size: 0.65, height: 150 },
  pillar: RISING,
  spike: { ...RISING, angle: -Math.PI / 2, copies: 3, extra: 1, size: 0.8 },
  talisman: { ...HEAVY, height: 40 },
  firework: { ...HEAVY, size: 1.5, height: 130 },
}

export const drawStrikes: EffectArt = (painter, frame, reduceFlash) => {
  frame.points.forEach(({ x, y }, index) => drawImpact(painter, { ...frame, x, y, seed: frame.seed + index * 131 }, reduceFlash))
}

function drawImpact(painter: EffectPainter, frame: EffectFrame, reduceFlash: boolean): void {
  const { x, y, radius, color, age, level, seed } = frame
  const fade = Math.max(0, 1 - age / STRIKE_ART_LIFE)
  const spread = Math.min(1, age / FALL_TIME)
  const crowded = isCrowded(frame)
  if (!crowded) circle(painter, 'disc', x, y, radius, color, flashAlpha(0.2 * fade, reduceFlash))
  circle(painter, 'ring', x, y, radius, color, flashAlpha(fade, reduceFlash))
  glow(painter, x, y, radius * 2, color, 0.75 * fade * fade, reduceFlash)
  const spokes = crowded ? (level >= 2 ? 5 : 3) : level >= 2 ? 9 : 6
  rays(painter, frame, spokes, radius * 0.3 * spread, radius * (0.5 + 0.45 * spread), 4, noise(seed, 1) * TURN, flashAlpha(fade, reduceFlash))
  if (frame.glyph === 'skyBolt') drawSkyBolt(painter, frame, reduceFlash)
  else drawFalling(painter, frame, fade)
  drawLevelLayers(painter, frame, reduceFlash)
}

function drawFalling(painter: EffectPainter, frame: EffectFrame, fade: number): void {
  const { x, y, radius, color, glyph, age, level, seed } = frame
  const style = FALLING[glyph] ?? HEAVY
  const remaining = Math.max(0, 1 - age / FALL_TIME)
  const full = style.copies + (level >= 2 ? style.extra : 0)
  const copies = isCrowded(frame) ? Math.ceil(full / 2) : full
  const size = Math.min(radius * style.size, 80)
  const room = radius - size / 2
  for (let copy = 0; copy < copies; copy++) {
    const bearing = noise(seed, copy + 10) * TURN
    const scatter = copies === 1 ? 0 : Math.max(0, room) * 0.9
    const left = x + Math.cos(bearing) * scatter
    const top = y + Math.sin(bearing) * scatter - remaining * style.height
    painter.draw(glyph, left, top, size, size, color, Math.min(1, fade * 2), style.angle)
  }
  if (level >= 2 && style.extra === 0) painter.draw(glyph, x, y - remaining * style.height * 1.5, size * 0.7, size * 0.7, color, fade * 0.5, style.angle)
}

function drawSkyBolt(painter: EffectPainter, frame: EffectFrame, reduceFlash: boolean): void {
  const { x, y, color, glyph, age, radius, seed } = frame
  painter.draw(glyph, x, y, radius, radius, highlight(color), flashAlpha(Math.max(0, 1 - age / STRIKE_ART_LIFE), reduceFlash))
  if (age >= FALL_TIME * 1.6) return
  const path = jaggedPath({ x, y: y - SKY_BOLT_HEIGHT }, { x, y }, seed)
  for (let index = 1; index < path.length; index++) {
    if (!isCrowded(frame)) painter.line(path[index - 1], path[index], 7, color, flashAlpha(0.6, reduceFlash))
    painter.line(path[index - 1], path[index], isCrowded(frame) ? 4 : 2.5, highlight(color), flashAlpha(1, reduceFlash))
  }
}

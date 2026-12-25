import { BOLT } from '../palette'
import { thinned } from './density'
import { TURN, circle, glow, isCrowded, rays, type EffectArt, type EffectFrame } from './frame'
import type { Glyph } from './glyphs'
import { drawLevelLayers } from './layers'
import { flickerSeed, jaggedPath, strokeBolt, thunderArc } from './lightning'
import { flashAlpha, noise, type EffectPainter } from './painter'
import { drawTalisman, TALISMAN_LIFE } from './talisman'

export const STRIKE_ART_LIFE = TALISMAN_LIFE

const FALL_TIME = 0.1
const FALL_HEIGHT = 110
const SKY_BOLT_HEIGHT = 140
const SKY_BOLT_LIFE = 0.16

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
  firework: { ...HEAVY, size: 1.5, height: 130 },
}

export const drawStrikes: EffectArt = (painter, frame, reduceFlash) => {
  if (frame.glyph === 'talisman') return drawTalisman(painter, frame, reduceFlash)
  const impact = frame.glyph === 'skyBolt' ? drawThunder : drawImpact
  frame.points.forEach(({ x, y }, index) => impact(painter, { ...frame, x, y, seed: frame.seed + index * 131 }, reduceFlash))
}

function drawThunder(painter: EffectPainter, frame: EffectFrame, reduceFlash: boolean): void {
  const { x, y, radius, age } = frame
  const fade = Math.max(0, 1 - age / STRIKE_ART_LIFE)
  const alpha = (value: number) => flashAlpha(value * fade, reduceFlash)
  circle(painter, 'halo', x, y, radius, BOLT.glow, alpha(0.9))
  circle(painter, 'ring', x, y, radius * 0.96, BOLT.mid, alpha(0.9))
  glow(painter, x, y, radius, BOLT.core, 0.7 * fade * fade, reduceFlash)
  if (age < SKY_BOLT_LIFE) drawSkyFall(painter, frame, reduceFlash)
  drawGroundArcs(painter, frame, alpha(1), reduceFlash)
  drawLevelLayers(painter, { ...frame, color: BOLT.glow }, reduceFlash)
}

function drawSkyFall(painter: EffectPainter, frame: EffectFrame, reduceFlash: boolean): void {
  const { x, y, radius, age, seed } = frame
  const alpha = flashAlpha(1 - (age / SKY_BOLT_LIFE) ** 2, reduceFlash)
  const flicker = flickerSeed(seed, age, reduceFlash)
  const sky = { x: x + (noise(seed, 3) - 0.5) * radius * 0.6, y: y - SKY_BOLT_HEIGHT }
  if (isCrowded(frame)) thunderArc(painter, sky, { x, y }, flicker, radius * 0.2, 2, alpha)
  else strokeBolt(painter, jaggedPath(sky, { x, y }, flicker, radius * 0.2), 2.2, 14, alpha)
}

function drawGroundArcs(painter: EffectPainter, frame: EffectFrame, alpha: number, reduceFlash: boolean): void {
  const { x, y, radius, form, particles } = frame
  const count = thinned(form, particles)
  const seed = flickerSeed(frame.seed, frame.age, reduceFlash)
  const turn = noise(frame.seed, 1) * TURN
  for (let arc = 0; arc < count; arc++) {
    const bearing = turn + (arc / count) * TURN
    const tip = { x: x + Math.cos(bearing) * radius * 0.85, y: y + Math.sin(bearing) * radius * 0.85 }
    if (!isCrowded(frame)) thunderArc(painter, { x, y }, tip, seed + arc, radius * 0.08, 1.3, alpha)
    else {
      painter.line({ x, y }, tip, 2.6, BOLT.mid, alpha)
      painter.line({ x, y }, tip, 1.2, BOLT.core, alpha)
    }
  }
}

function drawImpact(painter: EffectPainter, frame: EffectFrame, reduceFlash: boolean): void {
  const { x, y, radius, color, age, form, seed } = frame
  const fade = Math.max(0, 1 - age / STRIKE_ART_LIFE)
  const spread = Math.min(1, age / FALL_TIME)
  const crowded = isCrowded(frame)
  if (!crowded) circle(painter, 'disc', x, y, radius, color, flashAlpha(0.2 * fade, reduceFlash))
  circle(painter, 'ring', x, y, radius, color, flashAlpha(fade, reduceFlash))
  glow(painter, x, y, radius * 2, color, 0.75 * fade * fade, reduceFlash)
  const spokes = crowded ? (form >= 2 ? 5 : 3) : form >= 2 ? 9 : 6
  rays(painter, frame, spokes, radius * 0.3 * spread, radius * (0.5 + 0.45 * spread), 4, noise(seed, 1) * TURN, flashAlpha(fade, reduceFlash))
  drawFalling(painter, frame, fade)
  drawLevelLayers(painter, frame, reduceFlash)
}

function drawFalling(painter: EffectPainter, frame: EffectFrame, fade: number): void {
  const { x, y, radius, color, glyph, age, form, seed } = frame
  const style = FALLING[glyph] ?? HEAVY
  const remaining = Math.max(0, 1 - age / FALL_TIME)
  const full = style.copies + (form >= 2 ? style.extra : 0)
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
  if (form >= 2 && style.extra === 0) painter.draw(glyph, x, y - remaining * style.height * 1.5, size * 0.7, size * 0.7, color, fade * 0.5, style.angle)
}


import { BOLT } from '../palette'
import { thinned } from './density'
import { TURN, circle, glow, isCrowded, type EffectArt, type EffectFrame } from './frame'
import { drawLevelLayers } from './layers'
import { flickerSeed, jaggedPath, strokeBolt, thunderArc } from './lightning'
import { flashAlpha, noise, type EffectPainter } from './painter'

export const TALISMAN_LIFE = 0.45
export const SKY_STRIKE_LIFE = 0.3

export const TALISMAN_FALL = 0.045
const FALL_HEIGHT = 90

export const drawTalisman: EffectArt = (painter, frame, reduceFlash) => {
  frame.points.forEach(({ x, y }, index) => {
    const at = { ...frame, x, y, seed: frame.seed + index * 131 }
    if (frame.age < TALISMAN_FALL) drawFallingWard(painter, at, reduceFlash)
    else drawWardBlast(painter, at, reduceFlash)
  })
}

function drawFallingWard(painter: EffectPainter, frame: EffectFrame, reduceFlash: boolean): void {
  const { x, y, radius, age, form } = frame
  const alpha = (value: number) => flashAlpha(value, reduceFlash)
  const size = Math.min(radius * 0.6, 40)
  const top = y - (1 - age / TALISMAN_FALL) * FALL_HEIGHT
  circle(painter, 'halo', x, y, radius, BOLT.glow, alpha(0.5))
  circle(painter, 'ring', x, y, radius * 0.96, BOLT.mid, alpha(0.6))
  circle(painter, 'ring', x, y, radius * (0.9 - (0.5 * age) / TALISMAN_FALL), BOLT.core, alpha(0.7))
  for (let trail = 0; trail <= form; trail++) {
    painter.draw('diamond', x, top - trail * 9, size * 0.3, size * 0.6, BOLT.core, alpha(0.8 - trail * 0.14))
  }
  painter.draw('talisman', x, top, size, size, BOLT.mid, alpha(1))
}

function drawWardBlast(painter: EffectPainter, frame: EffectFrame, reduceFlash: boolean): void {
  const { x, y, radius, form } = frame
  const landed = frame.age - TALISMAN_FALL
  const fade = Math.max(0, 1 - landed / (TALISMAN_LIFE - TALISMAN_FALL))
  const alpha = (value: number) => flashAlpha(value * fade, reduceFlash)
  if (!isCrowded(frame)) circle(painter, 'disc', x, y, radius, BOLT.glow, alpha(0.18))
  circle(painter, 'halo', x, y, radius, BOLT.glow, alpha(0.9))
  circle(painter, 'ring', x, y, radius * 0.96, BOLT.mid, alpha(1))
  if (form >= 2) circle(painter, 'ring', x, y, radius * 0.65, BOLT.core, alpha(0.8))
  glow(painter, x, y, radius, BOLT.core, 0.8 * fade * fade, reduceFlash)
  drawBurstArcs(painter, frame, alpha(1), reduceFlash)
  drawShreds(painter, frame, alpha(1))
  drawLevelLayers(painter, { ...frame, age: landed, color: BOLT.glow }, reduceFlash)
}

function drawBurstArcs(painter: EffectPainter, frame: EffectFrame, alpha: number, reduceFlash: boolean): void {
  const { x, y, radius, form, particles } = frame
  const count = thinned(isCrowded(frame) ? 1 + form : 2 + form * 2, particles)
  const seed = flickerSeed(frame.seed, frame.age, reduceFlash)
  const turn = noise(frame.seed, 1) * TURN
  for (let arc = 0; arc < count; arc++) {
    const bearing = turn + (arc / count) * TURN
    const tip = { x: x + Math.cos(bearing) * radius * 0.88, y: y + Math.sin(bearing) * radius * 0.88 }
    thunderArc(painter, { x, y }, tip, seed + arc, radius * 0.08, 1.5, alpha)
  }
}

function drawShreds(painter: EffectPainter, frame: EffectFrame, alpha: number): void {
  const { x, y, radius, age, form, seed, particles } = frame
  const distance = radius * (0.3 + 0.55 * Math.min(1, (age - TALISMAN_FALL) / 0.15))
  const count = thinned(isCrowded(frame) ? form : 3 + form, particles)
  for (let shred = 0; shred < count; shred++) {
    const bearing = noise(seed, shred + 30) * TURN
    painter.draw('diamond', x + Math.cos(bearing) * distance, y + Math.sin(bearing) * distance, 9, 5, BOLT.core, alpha, bearing)
  }
}

export const drawSkyStrike: EffectArt = (painter, { x, y, points, age, seed }, reduceFlash) => {
  const alpha = flashAlpha(Math.max(0, 1 - age / SKY_STRIKE_LIFE), reduceFlash)
  const target = points[0] ?? { x, y }
  painter.draw('glow', x, y, 16, 16, BOLT.glow, alpha * 0.8)
  strokeBolt(painter, jaggedPath({ x, y }, target, flickerSeed(seed, age, reduceFlash), 9), 1.2, 9, alpha)
  painter.draw('glow', target.x, target.y, 34, 34, BOLT.glow, alpha * 0.9)
  painter.draw('glow', target.x, target.y, 16, 16, BOLT.core, alpha)
}

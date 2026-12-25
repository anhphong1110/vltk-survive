import { MANUAL_TUNING } from '../../data/manuals'
import type { Field } from '../../sim/fields'
import { BOLT } from '../palette'
import { TURN, circle, type EffectArt } from './frame'
import { flickerSeed, thunderArc } from './lightning'
import { flashAlpha, noise, type EffectPainter } from './painter'

const SPARK_ARCS = 3
export const ARC_LIFE = 0.25

export function drawSpark(painter: EffectPainter, field: Field, reduceFlash: boolean): void {
  const { x, y, radius, age, remaining } = field
  const fade = Math.min(1, remaining / (MANUAL_TUNING.phongLoiBo.duration / 2))
  const alpha = (value: number) => flashAlpha(value * fade, reduceFlash)
  circle(painter, 'halo', x, y, radius, BOLT.glow, alpha(0.4))
  const seed = flickerSeed(Math.round(x + y), age, reduceFlash)
  for (let arc = 0; arc < SPARK_ARCS; arc++) {
    const bearing = noise(seed, arc) * TURN
    const to = { x: x + Math.cos(bearing) * radius, y: y + Math.sin(bearing) * radius }
    thunderArc(painter, { x, y }, to, seed + arc, radius * 0.2, 1, alpha(0.85))
  }
}

export const drawArc: EffectArt = (painter, { x, y, points, seed, age }, reduceFlash) => {
  const alpha = flashAlpha(0.9 * Math.max(0, 1 - age / ARC_LIFE), reduceFlash)
  points.forEach((to, index) => thunderArc(painter, { x, y }, to, seed + index, 10, 1.4, alpha))
}

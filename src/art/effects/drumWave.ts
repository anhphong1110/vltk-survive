import { BOLT } from '../palette'
import { thinned } from './density'
import { TURN, circle, type EffectArt, type EffectFrame } from './frame'
import { drawLevelLayers } from './layers'
import { flickerSeed, thunderArc } from './lightning'
import { flashAlpha, noise, type EffectPainter } from './painter'

export const NOVA_LIFE = 0.4

const SPREAD_TIME = 0.12
const COMPRESSION = [0.82, 0.68, 0.5, 0.28]
const ARC_SPAN = 0.22
const ARC_REACH = 0.86

export const drawDrumWave: EffectArt = (painter, frame, reduceFlash) => {
  const { x, y, radius, form, age } = frame
  const fade = Math.max(0, 1 - age / NOVA_LIFE)
  const reach = radius * (0.35 + 0.65 * Math.min(1, age / SPREAD_TIME))
  const alpha = (value: number) => flashAlpha(value * fade, reduceFlash)
  circle(painter, 'disc', x, y, radius, BOLT.glow, alpha(0.1))
  circle(painter, 'halo', x, y, reach, BOLT.glow, alpha(0.85))
  circle(painter, 'ring', x, y, reach * 0.96, BOLT.mid, alpha(0.95))
  circle(painter, 'ring', x, y, reach * 0.92, BOLT.core, alpha(1))
  for (let band = 0; band < form; band++) {
    circle(painter, 'ring', x, y, reach * COMPRESSION[band], BOLT.mid, alpha(0.7 - band * 0.12))
  }
  drawRimArcs(painter, frame, reach, alpha(1), reduceFlash)
  if (form === 4) drawSpokes(painter, frame, reach, alpha(1), reduceFlash)
  drawLevelLayers(painter, { ...frame, color: BOLT.glow }, reduceFlash)
}

const around = ({ x, y }: EffectFrame, bearing: number, distance: number) => ({
  x: x + Math.cos(bearing) * distance,
  y: y + Math.sin(bearing) * distance,
})

function drawRimArcs(painter: EffectPainter, frame: EffectFrame, reach: number, alpha: number, reduceFlash: boolean): void {
  const count = thinned(2 + frame.form * 2, frame.particles)
  const seed = flickerSeed(frame.seed, frame.age, reduceFlash)
  for (let arc = 0; arc < count; arc++) {
    const bearing = (arc / count) * TURN + noise(frame.seed, arc) * 0.5
    const from = around(frame, bearing - ARC_SPAN, reach * ARC_REACH)
    const to = around(frame, bearing + ARC_SPAN, reach * ARC_REACH)
    thunderArc(painter, from, to, seed + arc, reach * 0.05, 1.4, alpha)
  }
}

function drawSpokes(painter: EffectPainter, frame: EffectFrame, reach: number, alpha: number, reduceFlash: boolean): void {
  const count = thinned(6, frame.particles)
  const seed = flickerSeed(frame.seed, frame.age, reduceFlash)
  for (let spoke = 0; spoke < count; spoke++) {
    const bearing = (spoke / count) * TURN + 0.3
    thunderArc(painter, around(frame, bearing, reach * 0.3), around(frame, bearing, reach * 0.8), seed + spoke + 40, reach * 0.07, 1.6, alpha)
  }
}

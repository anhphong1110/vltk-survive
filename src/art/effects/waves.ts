import type { VariantId } from '../../data/variants'
import { BOLT } from '../palette'
import { drawDrumWave, NOVA_LIFE } from './drumWave'
import { TURN, circle, type EffectArt, type EffectFrame } from './frame'
import { flashAlpha, type EffectPainter } from './painter'

const SPREAD_TIME = 0.2
const CHEVRONS = 10

const progress = ({ age }: EffectFrame) => Math.min(1, age / SPREAD_TIME)

const fading = ({ age }: EffectFrame, reduceFlash: boolean) => (value: number) =>
  flashAlpha(value * Math.max(0, 1 - age / NOVA_LIFE), reduceFlash)

function chevrons(painter: EffectPainter, frame: EffectFrame, distance: number, inward: boolean, alpha: number): void {
  for (let index = 0; index < CHEVRONS; index++) {
    const bearing = (index / CHEVRONS) * TURN
    const x = frame.x + Math.cos(bearing) * distance
    const y = frame.y + Math.sin(bearing) * distance
    const tip = inward ? -1 : 1
    for (const side of [-0.6, 0.6]) {
      const back = bearing + Math.PI * (inward ? 0 : 1) + side
      painter.line({ x, y }, { x: x + Math.cos(back) * 14, y: y + Math.sin(back) * 14 }, 3, BOLT.core, alpha)
    }
    painter.draw('diamond', x + Math.cos(bearing) * 4 * tip, y + Math.sin(bearing) * 4 * tip, 10, 4, BOLT.mid, alpha, bearing)
  }
}

const drawPushWave: EffectArt = (painter, frame, reduceFlash) => {
  drawDrumWave(painter, frame, reduceFlash)
  chevrons(painter, frame, frame.radius * (0.5 + 0.55 * progress(frame)), false, fading(frame, reduceFlash)(1))
}

const drawPullWave: EffectArt = (painter, frame, reduceFlash) => {
  const { x, y, radius } = frame
  const alpha = fading(frame, reduceFlash)
  const closing = radius * (1 - 0.7 * progress(frame))
  circle(painter, 'disc', x, y, radius, BOLT.glow, alpha(0.1))
  circle(painter, 'ring', x, y, radius, BOLT.mid, alpha(0.6))
  circle(painter, 'halo', x, y, closing, BOLT.glow, alpha(0.85))
  circle(painter, 'ring', x, y, closing, BOLT.core, alpha(1))
  chevrons(painter, frame, closing, true, alpha(1))
}

const drawWardWave: EffectArt = (painter, frame, reduceFlash) => {
  drawDrumWave(painter, frame, reduceFlash)
  const { x, y, radius } = frame
  const alpha = fading(frame, reduceFlash)
  const ward = radius * 0.35
  circle(painter, 'disc', x, y, ward, BOLT.mid, alpha(0.25))
  circle(painter, 'ring', x, y, ward, BOLT.core, alpha(1))
  circle(painter, 'ring', x, y, ward * 1.15, BOLT.glow, alpha(0.8))
}

export const WAVE_ART: Partial<Record<VariantId, EffectArt>> = { dayRa: drawPushWave, hutVao: drawPullWave, hoThe: drawWardWave }

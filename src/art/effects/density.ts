import { clamp } from '../../sim/arena'
import type { EffectPainter } from './painter'

export interface Density {
  alpha: number
  particles: number
}

const CALM_CROWD = 60
const FULL_CROWD = 150
const LEAST_ALPHA = 0.6
const LEAST_PARTICLES = 0.5

export function densityOf(enemyCount: number, slow: boolean): Density {
  const share = slow ? 1 : clamp((enemyCount - CALM_CROWD) / (FULL_CROWD - CALM_CROWD), 0, 1)
  return { alpha: 1 - (1 - LEAST_ALPHA) * share, particles: 1 - (1 - LEAST_PARTICLES) * share }
}

export const thinned = (count: number, particles: number) => Math.ceil(count * particles)

export function dimmed(painter: EffectPainter, share: number): EffectPainter {
  if (share === 1) return painter
  return {
    draw: (shape, x, y, width, height, color, alpha = 1, angle) =>
      painter.draw(shape, x, y, width, height, color, alpha * share, angle),
    line: (from, to, width, color, alpha = 1) => painter.line(from, to, width, color, alpha * share),
    sprite: (key, frame, x, y, options) => painter.sprite(key, frame, x, y, { ...options, alpha: (options?.alpha ?? 1) * share }),
  }
}

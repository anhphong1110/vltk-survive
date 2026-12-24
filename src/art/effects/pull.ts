import { TURN, circle, glow, highlight, orbiting, phase, type EffectArt } from './frame'
import { drawLevelLayers } from './layers'
import { flashAlpha } from './painter'

const INWARD = 0.6
const ARM_BEADS = 4

export const drawPull: EffectArt = (painter, frame, reduceFlash) => {
  const { x, y, radius, color, glyph, age, level } = frame
  const cycle = phase(age, INWARD)
  circle(painter, 'disc', x, y, radius, color, flashAlpha(0.18, reduceFlash))
  glow(painter, x, y, radius * 1.4, color, 0.3, reduceFlash)
  circle(painter, 'ring', x, y, radius, color, flashAlpha(0.8, reduceFlash))
  for (let wave = 0; wave < 2; wave++) {
    const closing = 1 - ((cycle + wave / 2) % 1)
    circle(painter, 'ring', x, y, radius * closing, highlight(color), flashAlpha(0.9 * (1 - closing * 0.5), reduceFlash))
  }
  const arms = level >= 2 ? 5 : 3
  const size = Math.min(20, radius * 0.22)
  for (let arm = 0; arm < arms; arm++) {
    for (let bead = 0; bead < ARM_BEADS; bead++) {
      const depth = (bead + cycle) / ARM_BEADS
      const bearing = (arm / arms) * TURN + age * 3 + depth * 2.6
      orbiting(painter, frame, glyph, bearing, (radius - size / 2) * (1 - depth), size * (1 - depth * 0.5), 0.9, bearing + Math.PI / 2)
    }
  }
  drawLevelLayers(painter, frame, reduceFlash)
}

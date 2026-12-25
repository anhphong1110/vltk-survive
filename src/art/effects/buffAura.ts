import type { BuffId } from '../../data/buffs'
import type { Point } from '../../sim/arena'
import { isKept } from './density'
import { TURN, phase } from './frame'
import { flashAlpha, type EffectPainter } from './painter'

export const AURA_COLORS: Record<BuffId, number> = { tuLoi: 0xffd76a, trongTran: 0xff5a2a, hoThanPhu: 0x45b4ff }

const FLATNESS = 0.42
const HALO_BLEED = 1.14

interface Aura {
  painter: EffectPainter
  ground: Point
  radius: number
  color: number
  time: number
  particles: number
  alpha: (value: number) => number
}

const marks = (count: number, { particles }: Aura) =>
  Array.from({ length: count }, (_, index) => index).filter((index) => isKept(index, particles))

type Motif = (aura: Aura) => void

const onRim = ({ ground, radius }: Aura, bearing: number, share = 1): Point => ({
  x: ground.x + Math.cos(bearing) * radius * share,
  y: ground.y + Math.sin(bearing) * radius * share * FLATNESS,
})

const ellipse = ({ painter, ground, color }: Aura, shape: 'ring' | 'halo', radius: number, alpha: number) =>
  painter.draw(shape, ground.x, ground.y, radius * 2, radius * 2 * FLATNESS, color, alpha)

const risingSparks: Motif = (aura) => {
  const { painter, color, time, alpha } = aura
  for (const spark of marks(4, aura)) {
    const rise = phase(time + spark * 0.17, 0.7)
    const root = onRim(aura, (spark / 4) * TURN + 0.4)
    const bend = { x: root.x + 3, y: root.y - 4 - rise * 7 }
    painter.line({ x: root.x, y: bend.y + 5 }, bend, 1.6, color, alpha(1 - rise))
    painter.line(bend, { x: root.x - 1, y: bend.y - 5 }, 1.6, color, alpha(1 - rise))
  }
}

const drumBeat: Motif = (aura) => {
  const { painter, radius, color, time, alpha } = aura
  const beat = phase(time, 0.5)
  ellipse(aura, 'ring', radius * (0.82 + 0.18 * beat), alpha(0.8 * (1 - beat)))
  for (const tick of marks(8, aura)) {
    const bearing = (tick / 8) * TURN
    painter.line(onRim(aura, bearing, 0.78), onRim(aura, bearing), 2.2, color, alpha(0.9))
  }
}

const orbitingWards: Motif = (aura) => {
  const { painter, color, time, alpha } = aura
  for (const ward of marks(4, aura)) {
    const at = onRim(aura, (ward / 4) * TURN + time * 1.6)
    painter.draw('diamond', at.x, at.y - 4, 7, 12, color, alpha(1))
  }
}

const AURAS: Record<BuffId, { spread: number; motif: Motif }> = {
  tuLoi: { spread: 2, motif: risingSparks },
  trongTran: { spread: 2.7, motif: drumBeat },
  hoThanPhu: { spread: 3.4, motif: orbitingWards },
}

export function drawBuffAuras(
  painter: EffectPainter,
  ground: Point,
  heroRadius: number,
  active: readonly BuffId[],
  time: number,
  reduceFlash: boolean,
  particles = 1,
): void {
  for (const id of active) {
    const { spread, motif } = AURAS[id]
    const aura: Aura = {
      painter,
      ground,
      radius: heroRadius * spread,
      color: AURA_COLORS[id],
      time,
      particles,
      alpha: (value) => flashAlpha(value, reduceFlash),
    }
    ellipse(aura, 'halo', aura.radius * HALO_BLEED, aura.alpha(0.6))
    ellipse(aura, 'ring', aura.radius, aura.alpha(0.9))
    motif(aura)
  }
}

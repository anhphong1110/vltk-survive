import { ENEMIES } from '../../../data/enemies'
import { shape, stroke, type Pen } from '../../pen'
import { SKELETON_UNIT, type Outfit } from '../humanoid'
import { FOE_BOOTS, FOE_HAIR, FOE_SKIN, FOE_TROUSERS, GRIP, humanoidFoe, inHand } from './humanoidFoe'

const UNIT = SKELETON_UNIT * 0.92
const BLADE_TILT = 38

function dao(pen: Pen): void {
  stroke(pen, 'M0,10 L0,-8', GRIP, 6)
  shape(pen, 'M-5,-7 L-7,-42 Q-3,-58 15,-62 Q12,-42 8,-7 Z', { fill: '#c9d3d8' })
  shape(pen, 'M-10,-10 L12,-10 L11,-5 L-9,-5 Z', { fill: '#b98d3c' })
}

function mask(pen: Pen, accent: string): void {
  shape(pen, 'M-14,-13 Q2,-8 15,-14 L13,-3 Q3,9 -9,0 Z', { fill: accent })
}

function strap(pen: Pen): void {
  shape(pen, 'M-20,-146 L-10,-150 L22,-86 L14,-82 Z', { fill: '#5a3a22' })
}

function outfitOf(accent: string): Outfit {
  return {
    robe: { base: '#46543f', dark: '#2f3b30', light: '#71835f' },
    sash: { base: accent, light: accent },
    hair: FOE_HAIR,
    skin: FOE_SKIN,
    trim: '#8c7a55',
    band: accent,
    trousers: FOE_TROUSERS,
    boots: FOE_BOOTS,
    collar: '#2a2420',
    mask: (pen) => mask(pen, accent),
    behind() {},
    backGrip() {},
    front(pen, { frontHand }) {
      strap(pen)
      inHand(pen, frontHand, BLADE_TILT, () => dao(pen))
    },
  }
}

export const THO_PHI = humanoidFoe({
  radius: ENEMIES.thoPhi.radius,
  width: 56,
  height: 60,
  feetY: 53,
  tall: 45,
  scale: { x: UNIT, y: UNIT },
  hold: (swing) => ({ frontArm: { upper: 42 + 8 * swing, lower: 100 + 8 * swing } }),
  outfit: outfitOf,
})

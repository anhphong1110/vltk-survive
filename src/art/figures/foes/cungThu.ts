import { ENEMIES } from '../../../data/enemies'
import { shape, stroke, type Pen } from '../../pen'
import { inHead, SKELETON_UNIT, type Outfit } from '../humanoid'
import { FOE_BOOTS, FOE_HAIR, FOE_SKIN, FOE_TROUSERS, GRIP, humanoidFoe, inHand } from './humanoidFoe'

function bow(pen: Pen): void {
  stroke(pen, 'M-12,-44 L-12,44', '#e9dfc4', 1.5)
  shape(pen, 'M-13,-45 Q9,-30 11,0 Q9,30 -13,45 L-10,37 Q1,24 1,0 Q1,-24 -10,-37 Z', { fill: '#b8793a' })
  stroke(pen, 'M0,-9 L0,9', GRIP, 7)
}

function quiver(pen: Pen): void {
  shape(pen, 'M-40,-168 L-28,-174 L-10,-104 L-24,-98 Z', { fill: '#4a2f1c' })
  for (const x of [-42, -35, -28]) shape(pen, `M${x},-188 L${x + 7},-176 L${x + 5},-168 L${x - 2},-172 Z`, { fill: '#e9dfc4' })
}

function neckScarf(pen: Pen, accent: string): void {
  shape(pen, 'M-12,-3 Q2,5 14,-4 L17,6 Q4,18 -13,8 Z', { fill: accent })
}

function conicalHat(pen: Pen): void {
  inHead(pen, () => {
    shape(pen, 'M-32,-27 L0,-54 L32,-27 Q0,-19 -32,-27 Z', { fill: '#b59a5e' })
    stroke(pen, 'M-18,-31 Q0,-26 18,-31', '#7d6636', 1.5)
  })
}

function outfitOf(accent: string): Outfit {
  return {
    robe: { base: '#6d5a3c', dark: '#4a3c28', light: '#8f7a52' },
    sash: { base: accent, light: accent },
    hair: FOE_HAIR,
    skin: FOE_SKIN,
    trim: '#a98f5c',
    band: accent,
    trousers: FOE_TROUSERS,
    boots: FOE_BOOTS,
    collar: '#33291d',
    cape: false,
    mask: (pen) => neckScarf(pen, accent),
    behind: (pen) => quiver(pen),
    backGrip() {},
    front(pen, { frontHand }) {
      conicalHat(pen)
      inHand(pen, frontHand, 0, () => bow(pen))
    },
  }
}

export const CUNG_THU = humanoidFoe({
  radius: ENEMIES.cungThu.radius,
  width: 52,
  height: 60,
  feetY: 53,
  tall: 45,
  scale: { x: SKELETON_UNIT * 0.8, y: SKELETON_UNIT * 0.9 },
  hold: (swing) => ({ frontArm: { upper: 68 + 4 * swing, lower: 94 + 4 * swing } }),
  outfit: outfitOf,
})

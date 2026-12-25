import { BOSS_STATS } from '../../../data/bosses'
import { circle, shape, stroke, type Pen } from '../../pen'
import { inHead, SKELETON_UNIT, type Outfit } from '../humanoid'
import { FOE_BOOTS, FOE_HAIR, FOE_SKIN, FOE_TROUSERS, GRIP, humanoidFoe, inHand } from './humanoidFoe'

const FUR = '#c4822f'
const STRIPE = '#2b1a10'
const BLADE_TILT = 16

function greatDao(pen: Pen): void {
  shape(pen, 'M-4,-66 L4,-66 L4,46 L-4,46 Z', { fill: GRIP })
  stroke(pen, 'M0,46 L0,-66', GRIP, 7)
  shape(pen, 'M-6,-64 L-12,-100 Q-4,-126 30,-126 Q19,-108 25,-86 Q14,-84 8,-64 Z', { fill: '#e4ecef' })
  shape(pen, 'M-13,-68 L15,-68 L13,-60 L-11,-60 Z', { fill: '#d9a13f' })
  circle(pen, 0, 48, 6, { fill: '#d9a13f' })
  shape(pen, 'M-3,-60 Q-18,-48 -14,-30 L-7,-36 L-4,-28 Q-6,-46 3,-56 Z', { fill: '#a3271d' })
}

function pelt(pen: Pen): void {
  shape(pen, 'M-30,-154 Q0,-168 34,-152 Q48,-126 34,-106 L22,-118 L-16,-112 L-24,-84 L-34,-96 L-46,-66 Q-58,-116 -30,-154 Z', {
    fill: FUR,
  })
  for (const [x, y] of [[-38, -132], [-46, -104], [-40, -84], [-28, -148], [30, -146]]) {
    shape(pen, `M${x - 6},${y} L${x + 12},${y + 3} L${x - 4},${y + 8} Z`, { fill: STRIPE, line: null })
  }
}

function pauldron(pen: Pen): void {
  shape(pen, 'M2,-150 Q26,-164 38,-138 L32,-126 L27,-134 L22,-124 L16,-134 Q10,-144 2,-150 Z', { fill: FUR })
  stroke(pen, 'M14,-152 L20,-142 M24,-153 L30,-140', STRIPE, 4)
}

function beard(pen: Pen): void {
  shape(pen, 'M-12,-9 Q2,-4 14,-10 Q14,8 4,12 Q-10,8 -12,-9 Z', { fill: '#241710' })
  stroke(pen, 'M-3,-6 Q3,-9 10,-7', '#6b4a32', 2)
}

function scarf(pen: Pen, accent: string): void {
  shape(pen, 'M-24,-153 Q2,-140 26,-154 L29,-136 Q4,-112 -24,-134 Z', { fill: '#2a1a12' })
  shape(pen, 'M-20,-150 Q2,-136 22,-151 L24,-140 Q4,-118 -20,-138 Z', { fill: accent })
  shape(pen, 'M-20,-143 Q-40,-130 -50,-106 L-38,-108 Q-30,-126 -14,-134 Z', { fill: accent })
}

function buckle(pen: Pen): void {
  circle(pen, -2, -82, 7, { fill: '#d9a13f' })
  circle(pen, -2, -82, 3, { fill: '#7a1f16' })
}

function fang(pen: Pen): void {
  inHead(pen, () => {
    stroke(pen, 'M-9,-33 L-2,-20', '#9a5a44', 1.8)
    circle(pen, -17, -9, 3.5, { fill: '#d9a13f' })
  })
}

function outfitOf(accent: string): Outfit {
  return {
    robe: { base: '#5a3424', dark: '#3b2117', light: '#7d4c33' },
    sash: { base: accent, light: accent },
    hair: FOE_HAIR,
    skin: FOE_SKIN,
    trim: '#d8b36a',
    band: accent,
    trousers: FOE_TROUSERS,
    boots: FOE_BOOTS,
    collar: '#2a1a12',
    mask: beard,
    behind: (pen) => pelt(pen),
    backGrip() {},
    front(pen, { frontHand }) {
      buckle(pen)
      scarf(pen, accent)
      pauldron(pen)
      fang(pen)
      inHand(pen, frontHand, BLADE_TILT, () => greatDao(pen))
    },
  }
}

export const TRAI_CHU = humanoidFoe({
  radius: BOSS_STATS.traiChu.radius,
  width: 168,
  height: 144,
  feetY: 130,
  tall: 95,
  scale: { x: SKELETON_UNIT * 2.3, y: SKELETON_UNIT * 2 },
  hold: (swing) => ({ frontArm: { upper: 36 + 6 * swing, lower: 92 + 6 * swing } }),
  outfit: outfitOf,
})

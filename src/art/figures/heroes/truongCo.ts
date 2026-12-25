import { circle, halo, oval, shape, stroke, OUTLINE, type Pen } from '../../pen'
import { drawHumanoid, inHead, SKELETON_UNIT, type Hand, type Outfit, type Rig } from '../humanoid'
import { poseOf } from '../pose'
import { parseFrame, type Figure, type Look } from '../types'

const SHAFT_BY_TIER = ['#d3a254', '#c9ced6', '#5fa8ff', '#ffc24a']
const HALO_FROM_TIER = 2
const FRAME = { width: 56, height: 64, feetY: 58 }
const FEET_BELOW_HERO = 9

function drum(pen: Pen): void {
  oval(pen, -9, 0, 19, 25, { fill: '#6e3b1c' })
  shape(pen, 'M-9,-25 L2,-25 Q21,-23 21,0 Q21,23 2,25 L-9,25 Z', { fill: '#a5341f' })
  oval(pen, -9, 0, 17, 23, { fill: '#ead9ae' })
  oval(pen, -9, 0, 12, 17, { line: '#b98d3c', width: 2 })
  shape(pen, 'M-14,-4 L-6,-8 L-9,0 L-3,0 L-12,10 L-10,3 L-16,3 Z', { fill: '#b8452c', line: null })
  for (const [x, y] of [[4, -17], [8, -6], [8, 6], [4, 17]]) circle(pen, x, y, 1.8, { fill: '#f0cf78', line: null })
}

function drumOnBack(pen: Pen, { facing, chest }: Rig): void {
  pen.save()
  if (facing === 'front') {
    pen.translate(chest.x - 27, chest.y - 2)
    pen.rotate(-0.24)
  } else {
    pen.translate(chest.x + 9, chest.y)
  }
  drum(pen)
  pen.restore()
}

function mallet(pen: Pen, { x, y, angle }: Hand, { tier }: Look): void {
  pen.save()
  pen.translate(x, y)
  pen.rotate(((-42 - angle) * Math.PI) / 180)
  stroke(pen, 'M-8,8 L14,-18', OUTLINE, 7)
  stroke(pen, 'M-8,8 L14,-18', SHAFT_BY_TIER[tier], 4)
  circle(pen, -10, 10, 6, { fill: '#b8452c' })
  if (tier >= HALO_FROM_TIER) halo(pen, -10, 10, 18, SHAFT_BY_TIER[tier])
  pen.restore()
}

function topknot(pen: Pen): void {
  inHead(pen, () => {
    oval(pen, -3, -48, 7, 8, { fill: '#241b2a' })
    stroke(pen, 'M-10,-43 L4,-43', '#f0d79a', 3.5)
  })
}

function outfitOf(look: Look): Outfit {
  return {
    robe: { base: '#b8452c', dark: '#7c2619', light: '#e2734a' },
    sash: { base: '#3450ad', light: '#6f8be6' },
    hair: { base: '#241b2a', light: '#5b4869' },
    skin: { base: '#f2c79f', dark: '#c98f68' },
    trim: '#f0d79a',
    band: '#f0cf78',
    trousers: '#4a3640',
    boots: '#2c2029',
    behind(pen, rig) {
      if (rig.facing === 'front') drumOnBack(pen, rig)
    },
    backGrip(pen, rig) {
      mallet(pen, rig.backHand, look)
    },
    front(pen, rig) {
      if (rig.facing === 'back') drumOnBack(pen, rig)
      topknot(pen)
    },
  }
}

export const TRUONG_CO: Figure = {
  width: FRAME.width,
  height: FRAME.height,
  originY: (FRAME.feetY - FEET_BELOW_HERO) / FRAME.height,
  feetY: FRAME.feetY,
  tall: 48,
  facings: ['front', 'back'],
  motions: ['idle', 'run', 'dash', 'cast', 'runCast'],
  paint(pen, frame, look) {
    const { motion, facing, index } = parseFrame(frame)
    pen.save()
    pen.translate(FRAME.width / 2, FRAME.feetY)
    pen.scale(SKELETON_UNIT, SKELETON_UNIT)
    drawHumanoid(pen, poseOf(motion, index), facing, outfitOf(look))
    pen.restore()
  },
}

import type { Point } from '../../sim/arena'
import { circle, shape, sideLight, stroke, type Pen } from '../pen'
import type { Limb, Pose } from './pose'
import type { Facing } from './types'

export interface Tones {
  base: string
  dark: string
  light: string
}

export interface Hand extends Point {
  angle: number
}

export interface Rig {
  facing: Facing
  chest: Point
  backHand: Hand
  frontHand: Hand
}

export interface Outfit {
  robe: Tones
  sash: { base: string; light: string }
  hair: { base: string; light: string }
  skin: { base: string; dark: string }
  trim: string
  band: string
  trousers: string
  boots: string
  collar?: string
  cape?: boolean
  mask?(pen: Pen): void
  behind(pen: Pen, rig: Rig): void
  backGrip(pen: Pen, rig: Rig): void
  front(pen: Pen, rig: Rig): void
}

export const SKELETON_UNIT = 48 / 198

const HIP_Y = -76
const HIPS = { front: 8, back: -3 }
const SHOULDERS = { front: { x: 16, y: -136 }, back: { x: -16, y: -136 } }
const THIGH = 40
const SHIN = 30
const ANKLE_Y = -9.5
const UPPER_ARM = 24
const FOREARM = 22
const CHEST = { x: 0, y: -116 }
const HEAD = { x: 3, y: -150.2, scale: 0.86 }

const radians = (degrees: number) => (degrees * Math.PI) / 180

export function reach({ x, y }: Point, length: number, angle: number): Point {
  return { x: x + Math.sin(radians(angle)) * length, y: y + Math.cos(radians(angle)) * length }
}

export function tube(pen: Pen, joints: readonly Point[], halves: readonly number[], fill: string | CanvasGradient): void {
  const sides = joints.map((joint, index) => {
    const from = joints[Math.max(0, index - 1)]
    const to = joints[Math.min(joints.length - 1, index + 1)]
    const length = Math.hypot(to.x - from.x, to.y - from.y)
    const across = { x: ((from.y - to.y) / length) * halves[index], y: ((to.x - from.x) / length) * halves[index] }
    return [
      `${joint.x + across.x},${joint.y + across.y}`,
      `${joint.x - across.x},${joint.y - across.y}`,
    ]
  })
  const outline = [...sides.map(([left]) => left), ...sides.map(([, right]) => right).reverse()]
  shape(pen, `M${outline.join(' L')} Z`, { fill })
}

export function inHead(pen: Pen, draw: () => void): void {
  pen.save()
  pen.translate(HEAD.x, HEAD.y)
  pen.scale(HEAD.scale, HEAD.scale)
  draw()
  pen.restore()
}

const legDrop = ({ upper, lower }: Limb) => THIGH * Math.cos(radians(upper)) + SHIN * Math.cos(radians(lower))

function armJoints(shoulder: Point, { upper, lower }: Limb): { elbow: Point; wrist: Point; hand: Hand } {
  const elbow = reach(shoulder, UPPER_ARM, upper)
  const wrist = reach(elbow, FOREARM, lower)
  return { elbow, wrist, hand: { ...reach(wrist, 5, lower), angle: lower } }
}

function arm(pen: Pen, shoulder: Point, pose: Limb, outfit: Outfit, sleeve: string | CanvasGradient, skin: string): void {
  const { elbow, wrist, hand } = armJoints(shoulder, pose)
  tube(pen, [shoulder, elbow, wrist], [10, 13.5, 11], sleeve)
  tube(pen, [reach(wrist, -5, pose.lower), reach(wrist, 1, pose.lower)], [12.5, 12.5], outfit.trim)
  circle(pen, hand.x, hand.y, 6.5, { fill: skin })
}

function leg(pen: Pen, hip: Point, pose: Limb, outfit: Outfit, toe: 1 | -1): void {
  const knee = reach(hip, THIGH, pose.upper)
  const ankle = reach(knee, SHIN, pose.lower)
  tube(pen, [hip, knee, ankle], [6.5, 7, 5.5], outfit.trousers)
  pen.save()
  pen.translate(ankle.x, ankle.y)
  pen.scale(toe, 1)
  shape(pen, 'M-7,-6.5 L7,-6.5 L18,6.5 Q18,9.5 13,9.5 L-8,9.5 Q-9,0 -7,-6.5 Z', { fill: outfit.boots })
  stroke(pen, 'M-7,-5 L7,-5', outfit.trim, 2.5)
  pen.restore()
}

function cape(pen: Pen, { sway }: Pose, { robe }: Outfit): void {
  shape(pen, `M-12,-4 Q-34,14 ${-52 - sway},${29 - sway * 0.6} Q${-40 - sway / 2},34 -30,31 Q-20,43 -6,38 L10,0 Z`, { fill: robe.dark })
}

function skirt(pen: Pen, pose: Pose, outfit: Outfit): void {
  const rear = (Math.min(pose.front.upper, pose.back.upper) + 18) * 0.6
  const fore = (Math.max(pose.front.upper, pose.back.upper) - 22) * 0.6
  const { base, dark, light } = outfit.robe
  shape(pen, `M-17,-8 Q-24,14 ${-33 + rear},37 Q${-16 + rear / 2},46 -3,39 L4,8 L14,39 Q28,40 ${39 + fore},28 Q26,8 17,-8 Z`, {
    fill: sideLight(pen, -33, 39, [dark, base, light]),
  })
  stroke(pen, `M${-32 + rear},33 Q${-16 + rear / 2},40 -4,35`, outfit.trim, 3)
  stroke(pen, `M13,35 Q26,36 ${36 + fore},25`, outfit.trim, 3)
  pen.save()
  pen.globalAlpha = 0.8
  stroke(pen, `M-13,0 Q-15,14 ${-21 + rear / 2},30 M17,2 Q20,12 ${26 + fore / 2},25`, dark, 2)
  pen.restore()
}

function torso(pen: Pen, facing: Facing, outfit: Outfit): void {
  const { robe, sash, trim } = outfit
  shape(pen, 'M-23,-146 Q0,-156 23,-146 Q22,-110 17,-80 L-17,-80 Q-24,-110 -23,-146 Z', {
    fill: sideLight(pen, -23, 23, [robe.dark, robe.base, robe.light]),
  })
  if (facing === 'front') {
    shape(pen, 'M-7,-152 L6,-126 L15,-151', { fill: outfit.collar ?? '#f7ecd2', line: trim, width: 3 })
    stroke(pen, 'M6,-126 L-9,-88', trim, 3)
  } else {
    stroke(pen, 'M-11,-149 Q2,-139 14,-149', trim, 3.5)
    stroke(pen, 'M1,-142 L1,-90', robe.dark, 2)
  }
  shape(pen, 'M-18,-89 Q0,-83 18,-89 L18,-77 Q0,-70 -18,-77 Z', { fill: sash.base })
  stroke(pen, 'M-15,-85 Q0,-80 15,-85', sash.light, 2.5)
  shape(pen, 'M8,-77 Q16,-64 11,-44 L20,-47 Q23,-66 15,-78 Z', { fill: sash.base })
  circle(pen, 10, -80, 5, { fill: trim })
}

function face(pen: Pen, { skin }: Outfit): void {
  stroke(pen, 'M3,-5 Q6,-4 9,-6', '#8a4a35', 1.6)
  stroke(pen, 'M6,-14 L8,-10 L5.5,-9.5', skin.dark, 1.3)
  stroke(pen, 'M-6,-20 L2,-18.5 M7,-18.5 L13,-20.5', '#1c1218', 2.2)
  for (const [x, radius, glint] of [[-1, 2, -0.4], [10, 1.8, 10.5]]) {
    circle(pen, x, -15, radius, { fill: '#1c1218', line: null })
    circle(pen, glint, -16, 0.7, { fill: '#ffffff', line: null })
  }
}

function headband(pen: Pen, facing: Facing, { band }: Outfit): void {
  shape(pen, 'M-15,-27 Q2,-23 16,-27 L15.5,-22.5 Q2,-18.5 -15,-22.5 Z', { fill: band })
  if (facing === 'front') shape(pen, 'M-14,-25 Q-30,-26 -42,-15 L-36,-12 Q-26,-20 -13,-21 Z', { fill: band })
  else {
    shape(pen, 'M-3,-22 Q-14,-6 -20,8 L-13,9 Q-8,-6 2,-20 Z', { fill: band })
    shape(pen, 'M1,-22 Q0,-6 -4,12 L3,11 Q8,-6 6,-21 Z', { fill: band })
  }
}

function head(pen: Pen, facing: Facing, outfit: Outfit): void {
  const { skin, hair } = outfit
  inHead(pen, () => {
    shape(pen, 'M-7,4 L7,4 L6,-8 L-6,-8 Z', { fill: skin.dark })
    shape(pen, 'M-17,-22 Q-26,-4 -20,14 Q-12,6 -10,-8 Z', { fill: hair.base })
    shape(pen, 'M-14,-24 Q-15,-8 -4,-1 Q3,3 8,-2 Q15,-9 14,-24 Q12,-37 0,-37 Q-13,-37 -14,-24 Z', {
      fill: sideLight(pen, -15, 15, [skin.dark, skin.base, skin.base]),
    })
    if (facing === 'front') {
      face(pen, outfit)
      shape(pen, 'M-16,-18 Q-21,-42 1,-43 Q20,-42 16,-20 Q12,-31 4,-31 Q-4,-24 -11,-25 Q-12,-19 -16,-13 Z', { fill: hair.base })
      outfit.mask?.(pen)
    } else {
      shape(pen, 'M-16,-18 Q-21,-42 1,-43 Q20,-42 16,-18 Q16,-2 3,2 Q-12,0 -16,-18 Z', { fill: hair.base })
    }
    stroke(pen, 'M-9,-35 Q0,-40 9,-35', hair.light, 2.5)
    headband(pen, facing, outfit)
  })
}

export function drawHumanoid(pen: Pen, pose: Pose, facing: Facing, outfit: Outfit): void {
  const hipY = ANKLE_Y - Math.max(legDrop(pose.front), legDrop(pose.back)) - pose.lift
  const rig: Rig = {
    facing,
    chest: CHEST,
    backHand: armJoints(SHOULDERS.back, pose.backArm).hand,
    frontHand: armJoints(SHOULDERS.front, pose.frontArm).hand,
  }
  const atHip = (draw: () => void) => {
    pen.save()
    pen.translate(0, hipY)
    draw()
    pen.restore()
  }
  const onTorso = (draw: () => void) =>
    atHip(() => {
      pen.translate(0, -pose.breath)
      pen.rotate(radians(pose.lean))
      pen.translate(0, -HIP_Y)
      draw()
    })

  if (outfit.cape !== false) atHip(() => cape(pen, pose, outfit))
  onTorso(() => {
    outfit.behind(pen, rig)
    arm(pen, SHOULDERS.back, pose.backArm, outfit, outfit.robe.dark, outfit.skin.dark)
    outfit.backGrip(pen, rig)
  })
  leg(pen, { x: HIPS.back, y: hipY }, pose.back, outfit, pose.heelTurned ? -1 : 1)
  leg(pen, { x: HIPS.front, y: hipY }, pose.front, outfit, 1)
  atHip(() => skirt(pen, pose, outfit))
  onTorso(() => {
    torso(pen, facing, outfit)
    head(pen, facing, outfit)
    const { dark, base, light } = outfit.robe
    arm(pen, SHOULDERS.front, pose.frontArm, outfit, sideLight(pen, 16, 62, [dark, base, light]), outfit.skin.base)
    outfit.front(pen, rig)
  })
}

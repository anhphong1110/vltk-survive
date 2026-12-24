import { BASE_PALETTE } from '../palette'
import { animate, createGrid, mirrored, outlined, stamp, type Action, type PixelGrid, type PixelSprite, type Side } from '../pixels'
import * as part from './truongCoParts'

const WIDTH = 32
const HEIGHT = 40

interface Pose {
  bob: number
  sway: number
  scarf: number
  leftArm: number
  rightArm: number
  front: keyof typeof part.LEGS_FRONT
  side: keyof typeof part.LEGS_SIDE
}

const still = { sway: 0, leftArm: 0, rightArm: 0, front: 'stand', side: 'stand' } as const

const IDLE: Pose[] = [
  { ...still, bob: 0, scarf: 0 },
  { ...still, bob: 1, scarf: 1 },
]

const RUN: Pose[] = [
  { bob: 0, sway: -1, scarf: 0, leftArm: 1, rightArm: -2, front: 'stepLeft', side: 'stepNear' },
  { bob: -1, sway: 0, scarf: 1, leftArm: 0, rightArm: 0, front: 'passing', side: 'passNear' },
  { bob: 0, sway: 1, scarf: 2, leftArm: -2, rightArm: 1, front: 'stepRight', side: 'stepFar' },
  { bob: -1, sway: 0, scarf: 3, leftArm: 0, rightArm: 0, front: 'passing', side: 'passFar' },
]

const DASH: Pose = { bob: 1, sway: 0, scarf: 0, leftArm: -2, rightArm: -2, front: 'passing', side: 'leap' }

function paintFront(grid: PixelGrid, pose: Pose, dashing: boolean): void {
  const { bob } = pose
  stamp(grid, part.DRUM_RIM, 5, 19 + bob)
  stamp(grid, mirrored(part.DRUM_RIM), 23, 19 + bob)
  if (dashing) stamp(grid, mirrored(part.SCARF_STREAM[0]).reverse(), 3, 9)
  stamp(grid, part.LEGS_FRONT[pose.front], 12, 34)
  stamp(grid, part.SKIRT_FRONT, 9 + pose.sway, 27)
  stamp(grid, part.TORSO_FRONT, 10, 19 + bob)
  stamp(grid, part.ARM_LEFT, 7, 20 + bob + pose.leftArm)
  stamp(grid, part.ARM_RIGHT, 22, 20 + bob + pose.rightArm)
  stamp(grid, part.HEAD_FRONT, 10, 8 + bob)
  stamp(grid, part.TOPKNOT, 14, 4 + bob)
  stamp(grid, part.SCARF_HANG[pose.scarf], 8, 19 + bob)
}

function paintBack(grid: PixelGrid, pose: Pose, dashing: boolean): void {
  const { bob } = pose
  stamp(grid, part.LEGS_FRONT[pose.front], 12, 34)
  stamp(grid, part.SKIRT_BACK, 9 + pose.sway, 27)
  stamp(grid, part.TORSO_BACK, 10, 19 + bob)
  stamp(grid, part.ARM_LEFT, 7, 20 + bob + pose.leftArm)
  stamp(grid, part.ARM_RIGHT, 22, 20 + bob + pose.rightArm)
  stamp(grid, ['u......u', '.u....u.'], 12, 19 + bob)
  part.paintDrumFace(grid, 16, 26 + bob, 7)
  stamp(grid, part.HEAD_BACK, 10, 8 + bob)
  stamp(grid, part.TOPKNOT, 14, 4 + bob)
  if (dashing) stamp(grid, part.SCARF_STREAM[0], 19, 24)
  else stamp(grid, part.SCARF_HANG[pose.scarf], 21, 19 + bob)
}

function paintLeft(grid: PixelGrid, pose: Pose, dashing: boolean): void {
  const { bob } = pose
  const lean = dashing ? -3 : 0
  stamp(grid, part.LEGS_SIDE[pose.side], 10, 34)
  stamp(grid, part.DRUM_SIDE, 19 + lean, 20 + bob)
  stamp(grid, part.SKIRT_SIDE, 10 + Math.min(pose.sway, 0), 27)
  stamp(grid, part.TORSO_SIDE, 11 + lean, 19 + bob)
  stamp(grid, part.ARM_SIDE, 13 + lean + pose.leftArm, 21 + bob)
  stamp(grid, part.HEAD_SIDE, 9 + lean, 8 + bob)
  stamp(grid, part.TOPKNOT, 16 + lean, 5 + bob)
  if (dashing) stamp(grid, part.SCARF_LONG, 17, 16)
  else stamp(grid, part.SCARF_STREAM[pose.scarf], 18, 17 + bob)
}

function poseOf(action: Action, index: number): Pose {
  if (action === 'dash') return DASH
  return action === 'run' ? RUN[index] : IDLE[index]
}

function paint(action: Action, side: Side, index: number): string[] {
  const grid = createGrid(WIDTH, HEIGHT)
  const painter = side === 'down' ? paintFront : side === 'up' ? paintBack : paintLeft
  painter(grid, poseOf(action, index), action === 'dash')
  const rows = outlined(grid)
  return side === 'right' ? mirrored(rows) : rows
}

export const TRUONG_CO: PixelSprite = {
  width: WIDTH,
  height: HEIGHT,
  palette: {
    ...BASE_PALETTE,
    s: '#f0c49a',
    S: '#c08a66',
    k: '#24161c',
    w: '#ffffff',
    h: '#2b2233',
    H: '#5a4766',
    r: '#c05a38',
    R: '#86321f',
    t: '#e07d4c',
    c: '#f3e2b8',
    C: '#c4a97a',
    i: '#3d55b0',
    I: '#28357a',
    j: '#6c88e0',
    b: '#b07a30',
    B: '#6b441d',
    g: '#e8bd62',
    u: '#6e4a2c',
    U: '#4c3220',
    d: '#4a3640',
    D: '#35262f',
    f: '#2e222a',
    F: '#1f171d',
  },
  frames: animate(paint),
}

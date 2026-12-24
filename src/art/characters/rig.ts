import { BASE_PALETTE } from '../palette'
import { animate, createGrid, mirrored, outlined, type Action, type PixelGrid, type PixelSprite, type Side } from '../pixels'
import { LEGS_FRONT, LEGS_SIDE } from './body'

const WIDTH = 32
const HEIGHT = 40

export interface Pose {
  bob: number
  sway: number
  flutter: number
  leftArm: number
  rightArm: number
  front: keyof typeof LEGS_FRONT
  side: keyof typeof LEGS_SIDE
}

export type Hand = 'left' | 'right'

export interface Painters {
  front(grid: PixelGrid, pose: Pose, dashing: boolean): void
  back(grid: PixelGrid, pose: Pose, dashing: boolean): void
  profile(grid: PixelGrid, pose: Pose, dashing: boolean, nearHand: Hand): void
}

const still = { sway: 0, leftArm: 0, rightArm: 0, front: 'stand', side: 'stand' } as const

const IDLE: Pose[] = [
  { ...still, bob: 0, flutter: 0 },
  { ...still, bob: 1, flutter: 1 },
]

const RUN: Pose[] = [
  { bob: 0, sway: -1, flutter: 0, leftArm: 1, rightArm: -2, front: 'stepLeft', side: 'stepNear' },
  { bob: -1, sway: 0, flutter: 1, leftArm: 0, rightArm: 0, front: 'passing', side: 'passNear' },
  { bob: 0, sway: 1, flutter: 2, leftArm: -2, rightArm: 1, front: 'stepRight', side: 'stepFar' },
  { bob: -1, sway: 0, flutter: 3, leftArm: 0, rightArm: 0, front: 'passing', side: 'passFar' },
]

const DASH: Pose = { bob: 1, sway: 0, flutter: 0, leftArm: -2, rightArm: -2, front: 'passing', side: 'leap' }

function poseOf(action: Action, index: number): Pose {
  if (action === 'dash') return DASH
  return action === 'run' ? RUN[index] : IDLE[index]
}

function paint(painters: Painters, action: Action, side: Side, index: number): string[] {
  const grid = createGrid(WIDTH, HEIGHT)
  const pose = poseOf(action, index)
  const dashing = action === 'dash'
  if (side === 'down') painters.front(grid, pose, dashing)
  else if (side === 'up') painters.back(grid, pose, dashing)
  else painters.profile(grid, pose, dashing, side)
  const rows = outlined(grid)
  return side === 'right' ? mirrored(rows) : rows
}

export function characterSprite(palette: Record<string, string>, painters: Painters): PixelSprite {
  return {
    width: WIDTH,
    height: HEIGHT,
    palette: { ...BASE_PALETTE, ...palette },
    frames: animate((action, side, index) => paint(painters, action, side, index)),
  }
}

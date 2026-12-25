import { MOTION_FRAMES, type Motion } from './types'

export interface Limb {
  upper: number
  lower: number
}

export interface Pose {
  front: Limb
  back: Limb
  frontArm: Limb
  backArm: Limb
  lean: number
  breath: number
  sway: number
  lift: number
  heelTurned: boolean
}

const limb = (upper: number, lower: number): Limb => ({ upper, lower })

const STANCE: Pose = {
  front: limb(22, 5),
  back: limb(-18, -20),
  frontArm: limb(35, 75),
  backArm: limb(-46, -42),
  lean: 0,
  breath: 0,
  sway: 0,
  lift: 0,
  heelTurned: true,
}

const CAST: readonly Partial<Pose>[] = [
  { lean: -6, frontArm: limb(-20, 70), backArm: limb(-95, -140), sway: -2 },
  { lean: 2, frontArm: limb(45, 115), backArm: limb(-75, -95), sway: 3 },
  { lean: 9, frontArm: limb(78, 82), backArm: limb(-46, -42), sway: 9 },
]

const DASH: Partial<Pose> = {
  front: limb(60, 25),
  back: limb(-50, -80),
  frontArm: limb(70, 95),
  backArm: limb(-75, -90),
  lean: 24,
  sway: 26,
  lift: 8,
  heelTurned: false,
}

function stride(phase: number): Limb {
  const upper = 4 + 36 * Math.sin(phase)
  return limb(upper, upper - 8 - 60 * Math.max(0, Math.cos(phase)))
}

function running(index: number, count: number): Partial<Pose> {
  const phase = (index / count + 0.25) * Math.PI * 2
  const swing = Math.sin(phase)
  return {
    front: stride(phase),
    back: stride(phase + Math.PI),
    frontArm: limb(15 - 40 * swing, 70 - 40 * swing),
    backArm: limb(-42 + 22 * swing, -40 + 25 * swing),
    lean: 10,
    sway: 16 + 5 * Math.cos(phase * 2),
    lift: 4 * Math.abs(swing),
    heelTurned: false,
  }
}

function breathing(index: number): Partial<Pose> {
  const rise = [0, 1, 2, 1][index]
  return { breath: rise, sway: rise * 2 }
}

function runningCast(index: number, count: number): Partial<Pose> {
  const { frontArm, backArm } = CAST[CAST.length - 1]
  return { ...running(index, count), frontArm, backArm }
}

const POSES: Record<Motion, (index: number, count: number) => Partial<Pose>> = {
  idle: breathing,
  run: running,
  dash: () => DASH,
  cast: (index) => CAST[index],
  runCast: runningCast,
}

export function poseOf(motion: Motion, index: number, count = MOTION_FRAMES[motion]): Pose {
  return { ...STANCE, ...POSES[motion](index, count) }
}

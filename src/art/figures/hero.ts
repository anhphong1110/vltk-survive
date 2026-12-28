import type { EffectPainter, SpriteOptions } from '../effects/painter.ts'
import type { Point } from '../point.ts'
import { frame, type Dir } from './motion.ts'
import type { Motion } from './types.ts'

export type Tier = 0 | 1 | 2 | 3
export type Pose = { aim: Dir; step: Dir | null; motion: Motion; seconds: number; tier: Tier }

export interface HeroCell {
  sheet: string
  x: number
  y: number
  w: number
  h: number
  hip: Point
  tip?: Point
}

export const HERO_SCALE = 1
const HIP_ABOVE_CENTER = 30
const FEET_BELOW_CENTER = 18
export const HIP_ABOVE_FEET = HIP_ABOVE_CENTER + FEET_BELOW_CENTER
export const HERO_HEIGHT_SU = HIP_ABOVE_FEET * 2
const STAFF_BEHIND: ReadonlySet<Dir> = new Set<Dir>([4, 5, 6, 7])

let cells: Readonly<Record<string, HeroCell>> = {}

export const useHeroFrames = (frames: Readonly<Record<string, HeroCell>>): void => {
  cells = frames
}

function legs({ motion, step }: Pose, index: number): string {
  if (motion !== 'run' && motion !== 'runCast') return `${motion}/${index}`
  return step === null ? 'idle/0' : `${step}/${index}`
}

function layers(pose: Pose): string[] {
  const { aim, motion, tier } = pose
  const index = frame(motion, pose.seconds)
  const lower = `lower/${aim}/${legs(pose, index)}`
  const upper = `upper/${aim}/${motion}/${index}`
  const staff = `staff/${aim}/${motion}/${index}/${tier}`
  return STAFF_BEHIND.has(aim) ? [lower, staff, upper] : [lower, upper, staff]
}

const hipOf = (feet: Point): Point => ({ x: feet.x, y: feet.y - HIP_ABOVE_FEET })

const onCell = (cell: HeroCell, hip: Point, point: Point): Point => ({
  x: hip.x + (point.x - cell.hip.x) * HERO_SCALE,
  y: hip.y + (point.y - cell.hip.y) * HERO_SCALE,
})

export function staffTip(pose: Pose, feet: Point): Point {
  const hip = hipOf(feet)
  for (const key of layers(pose)) {
    const cell = cells[key]
    if (cell?.tip) return onCell(cell, hip, cell.tip)
  }
  return hip
}

export function paintHero(painter: EffectPainter, pose: Pose, feet: Point, options: SpriteOptions = {}): void {
  const hip = hipOf(feet)
  for (const key of layers(pose)) {
    const cell = cells[key]
    if (cell) painter.sprite(cell.sheet, key, hip.x, hip.y, { ...options, originY: cell.hip.y / cell.h, scale: HERO_SCALE })
  }
}

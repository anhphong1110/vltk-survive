import type { Point } from '../../sim/arena'
import type { EffectPainter, SpriteOptions } from '../effects/painter'
import { frame, type Dir } from './motion'
import type { Motion } from './types'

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

export const HERO_SCALE = 0.5
export const HIP_ABOVE_CENTER = 15
export const FEET_BELOW_CENTER = 9
const STAFF_BEHIND: ReadonlySet<Dir> = new Set<Dir>([4, 5, 6, 7])

let cells: Record<string, HeroCell> = {}

export const useHeroFrames = (frames: unknown): void => {
  cells = frames as Record<string, HeroCell>
}

export const heroCell = (key: string): HeroCell | undefined => cells[key]

function legs({ motion, step }: Pose, index: number): string {
  if (motion !== 'run' && motion !== 'runCast') return `${motion}/${index}`
  return step === null ? 'idle/0' : `${step}/${index}`
}

export function layers(pose: Pose): string[] {
  const { aim, motion, tier } = pose
  const index = frame(motion, pose.seconds)
  const lower = `lower/${aim}/${legs(pose, index)}`
  const upper = `upper/${aim}/${motion}/${index}`
  const staff = `staff/${aim}/${motion}/${index}/${tier}`
  return STAFF_BEHIND.has(aim) ? [lower, staff, upper] : [lower, upper, staff]
}

export const hipOf = (at: Point): Point => ({ x: at.x, y: at.y - HIP_ABOVE_CENTER })

export const onCell = (cell: HeroCell, hip: Point, point: Point): Point => ({
  x: hip.x + (point.x - cell.hip.x) * HERO_SCALE,
  y: hip.y + (point.y - cell.hip.y) * HERO_SCALE,
})

export function staffTip(pose: Pose, at: Point): Point {
  const hip = hipOf(at)
  for (const key of layers(pose)) {
    const cell = cells[key]
    if (cell?.tip) return onCell(cell, hip, cell.tip)
  }
  return hip
}

export function paintHero(painter: EffectPainter, pose: Pose, at: Point, options: SpriteOptions = {}): void {
  const hip = hipOf(at)
  for (const key of layers(pose)) {
    const cell = cells[key]
    if (cell) painter.sprite(cell.sheet, key, hip.x, hip.y, { ...options, originY: cell.hip.y / cell.h, scale: HERO_SCALE })
  }
}

import type { Motion } from '../../src/art/figures/types'
import type { Point } from '../../src/sim/arena'
import frames from './assets/hero/frames.json'
import { frame, type Dir } from './motion'

export type Pose = { aim: Dir; step: Dir | null; motion: Motion; seconds: number; tier: 0 | 1 | 2 | 3 }

interface SheetFrame {
  sheet: string
  x: number
  y: number
  w: number
  h: number
  hip: Point
  tip?: Point
}

const FRAMES = frames as unknown as Record<string, SheetFrame>
const SCALE = 0.5
const HIP_ABOVE_CENTER = 15
export const FEET_BELOW_CENTER = 9
export const feetOf = (at: Point): Point => ({ x: at.x, y: at.y + FEET_BELOW_CENTER })
const STAFF_BEHIND: ReadonlySet<Dir> = new Set<Dir>([4, 5, 6, 7])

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

function drawShadow(ctx: CanvasRenderingContext2D, at: Point) {
  ctx.fillStyle = 'rgba(10, 14, 8, 0.34)'
  ctx.beginPath()
  ctx.ellipse(at.x, at.y + FEET_BELOW_CENTER, 14, 5, 0, 0, Math.PI * 2)
  ctx.fill()
}

export function drawHero(
  ctx: CanvasRenderingContext2D,
  images: Record<string, HTMLImageElement>,
  pose: Pose,
  at: Point,
): Point {
  const hip = { x: at.x, y: at.y - HIP_ABOVE_CENTER }
  let tip = hip
  drawShadow(ctx, at)
  for (const key of layers(pose)) {
    const cell = FRAMES[key]
    if (!cell) continue
    const image = images[cell.sheet]
    const left = hip.x - cell.hip.x * SCALE
    const top = hip.y - cell.hip.y * SCALE
    if (image) ctx.drawImage(image, cell.x, cell.y, cell.w, cell.h, left, top, cell.w * SCALE, cell.h * SCALE)
    if (cell.tip) tip = { x: left + cell.tip.x * SCALE, y: top + cell.tip.y * SCALE }
  }
  return tip
}

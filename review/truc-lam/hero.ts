import {
  FEET_BELOW_CENTER, HERO_SCALE, heroCell, hipOf, layers, onCell, staffTip, useHeroFrames, type Pose,
} from '../../src/art/figures/hero'
import type { Point } from '../../src/sim/arena'
import frames from './assets/hero/frames.json'

export { FEET_BELOW_CENTER, layers, type Pose }
export const feetOf = (at: Point): Point => ({ x: at.x, y: at.y + FEET_BELOW_CENTER })

useHeroFrames(frames)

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
  const hip = hipOf(at)
  drawShadow(ctx, at)
  for (const key of layers(pose)) {
    const cell = heroCell(key)
    const image = cell && images[cell.sheet]
    if (!cell || !image) continue
    const { x, y } = onCell(cell, hip, { x: 0, y: 0 })
    ctx.drawImage(image, cell.x, cell.y, cell.w, cell.h, x, y, cell.w * HERO_SCALE, cell.h * HERO_SCALE)
  }
  return staffTip(pose, at)
}

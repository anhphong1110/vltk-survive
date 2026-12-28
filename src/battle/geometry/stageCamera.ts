import { ARENA_HALF_DEPTH_SU, ARENA_HALF_WIDTH_SU } from '../../contracts/constants.ts'
import { DEPTH_SCALE } from '../../shell/groundProjection.ts'
import type { GroundProjector, GroundVector } from '../../ui/input/controls.ts'
import type { Point } from '../../art/point.ts'
import type { Area } from '../../art/scenery/stage.ts'

export const ARENA_MARGIN_SU = 120
export const MIN_VISIBLE_DEPTH_SU = 1044
export const MIN_VISIBLE_WIDTH_SU = 500

export type StageView = Point & Area

function clampCenter(hero: number, arenaHalf: number, viewHalf: number): number {
  const limit = arenaHalf + ARENA_MARGIN_SU - viewHalf
  if (limit <= 0) return 0
  return Math.min(limit, Math.max(-limit, hero))
}

export class StageCamera implements GroundProjector {
  private pointsPerSu = 1
  private halfViewWidth = 0
  private halfViewDepth = 0
  private x = 0
  private z = 0
  private heroX = 0
  private heroZ = 0

  get zoom(): number {
    return this.pointsPerSu
  }

  get centerX(): number {
    return this.x
  }

  get centerZ(): number {
    return this.z
  }

  get stageView(): StageView {
    return {
      x: this.x - this.halfViewWidth,
      y: (this.z - this.halfViewDepth) * DEPTH_SCALE,
      w: 2 * this.halfViewWidth,
      h: 2 * this.halfViewDepth * DEPTH_SCALE,
    }
  }

  resize(cssWidth: number, cssHeight: number): void {
    if (cssWidth <= 0 || cssHeight <= 0) return
    this.pointsPerSu = Math.min(
      cssHeight / (MIN_VISIBLE_DEPTH_SU * DEPTH_SCALE),
      cssWidth / MIN_VISIBLE_WIDTH_SU,
    )
    this.halfViewWidth = cssWidth / (2 * this.pointsPerSu)
    this.halfViewDepth = cssHeight / (2 * this.pointsPerSu * DEPTH_SCALE)
    this.follow(this.heroX, this.heroZ)
  }

  follow(heroX: number, heroZ: number): void {
    this.heroX = heroX
    this.heroZ = heroZ
    this.x = clampCenter(heroX, ARENA_HALF_WIDTH_SU, this.halfViewWidth)
    this.z = clampCenter(heroZ, ARENA_HALF_DEPTH_SU, this.halfViewDepth)
  }

  screenToGround(ndcX: number, ndcY: number, out: GroundVector): GroundVector {
    out.x = this.x + ndcX * this.halfViewWidth
    out.z = this.z - ndcY * this.halfViewDepth
    return out
  }

  screenDirectionToGround(right: number, up: number, out: GroundVector): GroundVector {
    const depth = -up / DEPTH_SCALE
    const stretched = Math.hypot(right, depth)
    const keepLength = stretched > 0 ? Math.hypot(right, up) / stretched : 0
    out.x = stretched > 0 ? right * keepLength : 0
    out.z = stretched > 0 ? depth * keepLength : 0
    return out
  }
}

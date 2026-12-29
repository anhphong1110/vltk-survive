import { DEPTH_SCALE } from '../../shell/groundProjection.ts'
import type { Point } from '../../art/point.ts'

const SOFT_EDGE_RADIANS = 0.18

export function maskWedge(
  rgba: Uint8ClampedArray,
  width: number,
  apex: Point,
  halfAngle: number,
): void {
  for (let index = 3; index < rgba.length; index += 4) {
    const pixel = (index - 3) / 4
    const x = (pixel % width) + 0.5 - apex.x
    const y = Math.floor(pixel / width) + 0.5 - apex.y
    const inside = halfAngle - Math.abs(Math.atan2(y / DEPTH_SCALE, x))
    rgba[index] = rgba[index]! * Math.min(1, Math.max(0, inside / SOFT_EDGE_RADIANS))
  }
}

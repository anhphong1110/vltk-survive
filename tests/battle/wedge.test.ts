import { expect, test } from 'vitest'
import { maskWedge } from '../../src/battle/geometry/wedge.ts'
import { DEPTH_SCALE } from '../../src/shell/groundProjection.ts'

const SIZE = 101
const APEX = { x: 50.5, y: 50.5 }

function alphaAt(rgba: Uint8ClampedArray, radians: number): number {
  const x = Math.floor(APEX.x + Math.cos(radians) * 40)
  const y = Math.floor(APEX.y + Math.sin(radians) * 40 * DEPTH_SCALE)
  return rgba[(y * SIZE + x) * 4 + 3]!
}

test('keeps only the ground wedge around the facing side of the sheet', () => {
  const rgba = new Uint8ClampedArray(SIZE * SIZE * 4).fill(255)

  maskWedge(rgba, SIZE, APEX, 0.6)

  expect([0, 0.3, -0.3].map((angle) => alphaAt(rgba, angle))).toEqual([255, 255, 255])
  expect([0.75, -0.75, Math.PI / 2, Math.PI].map((angle) => alphaAt(rgba, angle))).toEqual([0, 0, 0, 0])
})

import { expect, test } from 'vitest'
import type { GroundMatrix } from '../../src/art/effects/painter.ts'
import { groundMatrix } from '../../src/battle/geometry/groundTransform.ts'
import type { Point } from '../../src/art/point.ts'
import { DEPTH_SCALE } from '../../src/shell/groundProjection.ts'

const turned = ({ x, y }: Point, angle: number): Point => ({
  x: x * Math.cos(angle) - y * Math.sin(angle),
  y: x * Math.sin(angle) + y * Math.cos(angle),
})

const composed = ({ spin, scaleX, scaleY, tilt }: GroundMatrix, point: Point): Point => {
  const local = turned(point, tilt)
  return turned({ x: local.x * scaleX, y: local.y * scaleY }, spin)
}

const onGround = (facing: number, along: number, across: number, { x, y }: Point): Point => {
  const world = turned({ x: x * along, y: y * across }, facing)
  return { x: world.x, y: world.y * DEPTH_SCALE }
}

test.each([0, 0.7, Math.PI / 2, -2.1])('lays a sheet on the ground facing %s', (facing) => {
  for (const [along, across] of [[1, 1], [2, 0.5], [0.4, 3]] as const) {
    const matrix = groundMatrix(facing, along, across)
    for (const point of [{ x: 1, y: 0 }, { x: 0, y: 1 }]) {
      const expected = onGround(facing, along, across, point)
      const actual = composed(matrix, point)
      expect(actual.x).toBeCloseTo(expected.x, 6)
      expect(actual.y).toBeCloseTo(expected.y, 6)
    }
  }
})

test.each([[1, 1], [2, 0.5], [0.4, 3]])('does not rotate a sheet facing right, scaled %s by %s', (along, across) => {
  const matrix = groundMatrix(0, along, across)

  expect(matrix.spin).toBeCloseTo(0, 9)
  expect(matrix.tilt).toBeCloseTo(0, 9)
  expect(matrix.scaleX).toBeCloseTo(along, 9)
  expect(matrix.scaleY).toBeCloseTo(across * DEPTH_SCALE, 9)
})

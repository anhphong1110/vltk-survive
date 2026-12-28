import { expect, test } from 'vitest'
import { screenAngleOfGround, stageAngleOfGround, toStage } from '../../src/shell/groundProjection.ts'

test('squeezes depth and keeps the horizontal axis', () => {
  expect(toStage(100, 100)).toEqual({ x: 100, y: 69 })
})

test('turns ground bearings into on-screen bearings', () => {
  expect(screenAngleOfGround(0)).toBeCloseTo(0)
  expect(screenAngleOfGround(-Math.PI / 2)).toBeCloseTo(Math.PI / 2)
  expect(screenAngleOfGround(Math.PI / 4)).toBeCloseTo(-Math.atan(0.69))
  expect(stageAngleOfGround(Math.PI / 4)).toBeCloseTo(Math.atan(0.69))
})

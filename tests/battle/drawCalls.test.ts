import { expect, test } from 'vitest'
import { countDrawCalls } from '../../src/battle/phaser/drawCalls.ts'

test('counts the draws of each frame and still passes them on', () => {
  const issued: number[][] = []
  const gl = {
    drawElements: (...args: number[]) => void issued.push(args),
    drawArraysInstanced: (...args: number[]) => void issued.push(args),
  }
  const take = countDrawCalls(gl)

  gl.drawElements(4, 6, 1, 0)
  gl.drawArraysInstanced(5, 0, 4, 9)

  expect(take()).toBe(2)
  expect(take()).toBe(0)
  expect(issued).toEqual([[4, 6, 1, 0], [5, 0, 4, 9]])
})

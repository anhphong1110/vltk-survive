import { expect, test } from 'vitest'
import { countDrawCalls } from '../../src/battle/phaser/drawCalls.ts'

function fakeRenderer() {
  const issued: number[][] = []
  const record = (...args: number[]) => void issued.push(args)
  const gl = { drawElements: record, drawArraysInstanced: record }
  const renderer = {
    drawElements: (...args: number[]) => gl.drawElements(...args),
    drawInstancedArrays: (...args: number[]) => gl.drawArraysInstanced(...args),
  }
  const restoreContext = () => {
    gl.drawArraysInstanced = (...args: number[]) => record(...args)
  }
  return { renderer, issued, restoreContext }
}

test('counts the draws of each frame and still passes them on', () => {
  const { renderer, issued } = fakeRenderer()
  const take = countDrawCalls(renderer)

  renderer.drawElements(4, 6, 1, 0)
  renderer.drawInstancedArrays(5, 0, 4, 9)

  expect(take()).toBe(2)
  expect(take()).toBe(0)
  expect(issued).toEqual([[4, 6, 1, 0], [5, 0, 4, 9]])
})

test('still counts after a restored context hands the GL new draw functions', () => {
  const { renderer, restoreContext } = fakeRenderer()
  const take = countDrawCalls(renderer)

  restoreContext()
  renderer.drawElements(4, 6, 1, 0)
  renderer.drawInstancedArrays(5, 0, 4, 9)

  expect(take()).toBe(2)
})

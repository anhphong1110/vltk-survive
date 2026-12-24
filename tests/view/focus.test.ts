import { describe, expect, test } from 'vitest'
import { menuKey, moveFocus, stepFocus, type Box } from '../../src/view/focus'

const box = (x: number, y: number, w = 40, h = 20): Box => ({ x, y, w, h })
const boxes = [box(0, 0), box(100, 0), box(200, 0), box(0, 50), box(100, 50), box(0, 100, 240)]

describe('chuyển ô chọn', () => {
  test.each([
    [0, 'right', 1],
    [1, 'left', 0],
    [1, 'down', 4],
    [2, 'down', 5],
    [4, 'up', 1],
    [3, 'down', 5],
    [4, 'down', 5],
    [5, 'up', 4],
  ] as const)('từ ô %i sang %s tới ô %i', (from, direction, to) => {
    expect(moveFocus(boxes, from, direction)).toBe(to)
  })

  test('không có ô nào theo hướng đó thì đứng yên', () => {
    expect(moveFocus(boxes, 0, 'up')).toBe(0)
    expect(moveFocus(boxes, 2, 'right')).toBe(2)
  })

  test('Tab đi vòng qua mọi ô', () => {
    expect(stepFocus(3, 2, 1)).toBe(0)
    expect(stepFocus(3, 0, -1)).toBe(2)
  })
})

describe('phím trong menu', () => {
  test('mũi tên, WASD và Tab', () => {
    expect(menuKey('ArrowLeft', false, false)).toEqual({ type: 'move', direction: 'left' })
    expect(menuKey('KeyS', false, true)).toEqual({ type: 'move', direction: 'down' })
    expect(menuKey('Tab', false, false)).toEqual({ type: 'step', step: 1 })
    expect(menuKey('Tab', true, false)).toEqual({ type: 'step', step: -1 })
  })

  test('chọn và quay lại bỏ qua phím đang giữ từ cảnh trước', () => {
    for (const code of ['Enter', 'NumpadEnter', 'Space']) {
      expect(menuKey(code, false, false)).toEqual({ type: 'activate' })
      expect(menuKey(code, false, true)).toBeNull()
    }
    expect(menuKey('Escape', false, false)).toEqual({ type: 'back' })
    expect(menuKey('Escape', false, true)).toBeNull()
    expect(menuKey('KeyQ', false, false)).toBeNull()
  })
})

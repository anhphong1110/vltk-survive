import { describe, expect, test } from 'vitest'
import { battleBuff, battleClick, battleKey } from '../../src/view/battleKeys'

const fighting = { over: false, paused: false }
const paused = { over: false, paused: true }
const over = { over: true, paused: false }

describe('phím trong trận', () => {
  test('Esc mở menu, khi đang tạm dừng và trận đã xong thì không làm gì', () => {
    expect(battleKey('Escape', false, fighting)).toBe('pause')
    expect(battleKey('Escape', false, paused)).toBeNull()
    expect(battleKey('Escape', true, fighting)).toBeNull()
  })

  test('Esc sau khi chết hoặc qua màn không làm gì', () => {
    expect(battleKey('Escape', false, over)).toBeNull()
  })

  test('Enter chỉ sang cảnh khi trận đã xong, giữ phím thì không', () => {
    expect(battleKey('Enter', false, over)).toBe('continue')
    expect(battleKey('NumpadEnter', false, over)).toBe('continue')
    expect(battleKey('Enter', true, over)).toBeNull()
    expect(battleKey('Enter', false, fighting)).toBeNull()
  })

  test('Space tự lặp không lướt, phím đi vẫn nhận khi giữ', () => {
    expect(battleKey('Space', false, fighting)).toBe('control')
    expect(battleKey('Space', true, fighting)).toBeNull()
    expect(battleKey('KeyD', true, fighting)).toBe('control')
    expect(battleKey('KeyD', false, paused)).toBeNull()
    expect(battleKey('Space', false, over)).toBeNull()
  })

  test('B mở Trang Bị chỉ ở sân tập, lúc đang đánh', () => {
    expect(battleKey('KeyB', false, { ...fighting, training: true })).toBe('gear')
    expect(battleKey('KeyB', true, { ...fighting, training: true })).toBeNull()
    expect(battleKey('KeyB', false, { ...paused, training: true })).toBeNull()
    expect(battleKey('KeyB', false, fighting)).not.toBe('gear')
  })

  test('K mở Võ Công chỉ ở sân tập, lúc đang đánh', () => {
    expect(battleKey('KeyK', false, { ...fighting, training: true })).toBe('arts')
    expect(battleKey('KeyK', true, { ...fighting, training: true })).toBeNull()
    expect(battleKey('KeyK', false, { ...paused, training: true })).toBeNull()
    expect(battleKey('KeyK', false, fighting)).not.toBe('arts')
  })

  test('bấm chuột sang cảnh khi trận xong, menu tạm dừng tự lo việc chơi tiếp', () => {
    expect(battleClick({ ...paused, sinceOver: 0 })).toBeNull()
    expect(battleClick({ ...over, sinceOver: 2 })).toBe('continue')
    expect(battleClick({ ...fighting, sinceOver: 0 })).toBeNull()
  })

  test('đang bấm liên tục thì hết màn: chưa đi tiếp trong 0,6 giây đầu', () => {
    expect(battleClick({ ...over, sinceOver: 0 })).toBeNull()
    expect(battleClick({ ...over, sinceOver: 0.59 })).toBeNull()
    expect(battleClick({ ...over, sinceOver: 0.6 })).toBe('continue')
  })

  test('bấm chuột chỉ bật buff khi đang đánh', () => {
    const right = { button: 2, ctrlKey: false }
    expect(battleBuff(right, fighting)).toBe(1)
    expect(battleBuff(right, paused)).toBeNull()
    expect(battleBuff(right, over)).toBeNull()
  })
})

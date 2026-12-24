import { describe, expect, test } from 'vitest'
import { createInputState } from '../../src/view/input'

function holding(...codes: string[]) {
  const input = createInputState()
  for (const code of codes) input.press(code)
  return input
}

describe('điều khiển', () => {
  test.each([
    ['KeyW', 'ArrowUp', 0, -1],
    ['KeyS', 'ArrowDown', 0, 1],
    ['KeyA', 'ArrowLeft', -1, 0],
    ['KeyD', 'ArrowRight', 1, 0],
  ])('%s và %s cho cùng kết quả', (letter, arrow, x, y) => {
    expect(holding(letter).read()).toEqual({ x, y, dash: false })
    expect(holding(arrow).read()).toEqual({ x, y, dash: false })
    expect(holding(letter, arrow).read()).toEqual({ x, y, dash: false })
  })

  test('hai phím ngược nhau triệt tiêu, thả một phím thì đi theo phím còn lại', () => {
    const input = holding('KeyA', 'KeyD')
    expect(input.read().x).toBe(0)
    input.release('KeyA')
    expect(input.read().x).toBe(1)
  })

  test('clear dừng nhân vật và bỏ lệnh lướt đang chờ', () => {
    const input = holding('KeyD', 'Space')
    input.clear()
    expect(input.read()).toEqual({ x: 0, y: 0, dash: false })
  })

  test('phím bấm khi đang giữ Cmd không được tính', () => {
    const input = createInputState()
    input.press('KeyA', true)
    input.press('KeyD', true)
    input.press('Space', true)
    expect(input.read()).toEqual({ x: 0, y: 0, dash: false })
  })

  test.each(['MetaLeft', 'MetaRight'])('bấm hoặc nhả %s thì bỏ mọi phím đang giữ', (meta) => {
    const input = holding('KeyD', 'Space')
    input.press(meta, true)
    expect(input.read()).toEqual({ x: 0, y: 0, dash: false })
    input.press('KeyW')
    input.release(meta)
    expect(input.read().y).toBe(0)
  })

  test('dash chỉ đúng một lần mỗi lần bấm, kể cả khi phím tự lặp', () => {
    const input = holding('Space')
    expect(input.read().dash).toBe(true)
    input.press('Space')
    expect(input.read().dash).toBe(false)
    input.release('Space')
    input.press('Space')
    expect(input.read().dash).toBe(true)
  })

  test('bấm nhả Space trước khi đọc vẫn được tính', () => {
    const input = holding('Space')
    input.release('Space')
    expect(input.read().dash).toBe(true)
  })
})

import { describe, expect, test } from 'vitest'
import { createLoop } from '../../src/view/loop'

const FRAME = 1000 / 60

function counted() {
  let steps = 0
  const loop = createLoop(() => steps++)
  return { loop, steps: () => steps }
}

describe('vòng lặp', () => {
  test('một giây khung hình đều chạy đúng 60 bước', () => {
    const { loop, steps } = counted()
    for (let frame = 0; frame < 60; frame++) loop.advance(FRAME)
    expect(steps()).toBe(60)
  })

  test('khung hình ngắn được cộng dồn thành bước', () => {
    const { loop, steps } = counted()
    loop.advance(FRAME / 2)
    expect(steps()).toBe(0)
    loop.advance(FRAME / 2)
    expect(steps()).toBe(1)
  })

  test('khung hình quá dài chạy tối đa 5 bước và bỏ phần dư', () => {
    const { loop, steps } = counted()
    loop.advance(5000)
    expect(steps()).toBe(5)
    loop.advance(0)
    expect(steps()).toBe(5)
  })

  test('tạm dừng không chạy bước nào, chạy tiếp không chạy bù', () => {
    const { loop, steps } = counted()
    loop.advance(FRAME / 2)
    loop.pause()
    expect(loop.paused).toBe(true)
    loop.advance(5000)
    expect(steps()).toBe(0)
    loop.resume()
    expect(loop.paused).toBe(false)
    loop.advance(FRAME / 2)
    expect(steps()).toBe(0)
    loop.advance(FRAME / 2)
    expect(steps()).toBe(1)
  })

  test('tạm dừng giữa một khung hình thì dừng các bước còn lại', () => {
    let steps = 0
    const loop = createLoop(() => {
      steps++
      loop.pause()
    })
    loop.advance(5000)
    expect(steps).toBe(1)
  })
})

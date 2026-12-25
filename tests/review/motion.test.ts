import { describe, expect, it } from 'vitest'
import { advance, face, frame, stride } from '../../review/truc-lam/motion'
import type { Point } from '../../src/sim/arena'

const ray = (degrees: number): Point => ({
  x: Math.cos((degrees * Math.PI) / 180),
  y: Math.sin((degrees * Math.PI) / 180),
})

describe('hướng ngắm và bước chân', () => {
  it('giữ hướng trong vùng đệm nhưng quay được qua mốc 0', () => {
    expect(face({ x: 0, y: 0 }, 6)).toBe(6)
    expect([21, 24, 26, -26].map(a => face(ray(a), 0))).toEqual([0, 0, 1, 7])
  })

  it('chân chỉ theo dịch chuyển còn lại ở biên', () => {
    const p = { x: 950, y: 120 }
    expect(stride(p, advance(p, { x: 4, y: 4 }), 0)).toBe(2)
    expect(stride(p, advance(p, { x: 4, y: 0 }), 0)).toBeNull()
    expect(stride(p, { x: 940, y: 120 }, 0)).toBe(4)
  })

  it('giữ nhịp chạy, kẹp tư thế thi triển cuối', () => {
    expect([frame('run', 0.4), frame('runCast', 0.4), frame('cast', 0.4)]).toEqual([5, 5, 2])
    expect([frame('idle', 0.9), frame('dash', 3)]).toEqual([0, 0])
  })
})

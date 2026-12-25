import { describe, expect, test } from 'vitest'
import { drawBirths } from '../../src/view/births'
import { COLORS } from '../../src/view/colors'
import type { Painter } from '../../src/view/painter'

describe('dấu sinh', () => {
  test('vẽ tại chỗ sắp sinh, không lẫn với tiền hay màu đỏ cảnh báo', () => {
    const marks: { x: number; y: number; color: number }[] = []
    const record = (_shape: string, x: number, y: number, _width: number, _height: number, color: number) => marks.push({ x, y, color })
    const painter = { draw: record } as unknown as Painter

    drawBirths(painter, [{ kind: 'thoPhi', x: 30, y: 40, remaining: 0.35, total: 0.7, parentId: 1 }])

    expect(marks.length).toBeGreaterThan(0)
    for (const mark of marks) {
      expect(mark).toMatchObject({ x: 30, y: 50 })
      expect(mark.color).not.toBe(COLORS.danger)
      expect(mark.color).not.toBe(COLORS.silver)
    }
  })
})

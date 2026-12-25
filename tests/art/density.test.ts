import { expect, test } from 'vitest'
import { densityOf, dimmed } from '../../src/art/effects/density'
import { recordDraws } from './recorder'

test('mật độ: 59, 105, 150 quái cho alpha 1, 0.8, 0.6', () => {
  expect(densityOf(59, false)).toEqual({ alpha: 1, particles: 1 })
  expect(densityOf(105, false).alpha).toBeCloseTo(0.8)
  expect(densityOf(105, false).particles).toBeCloseTo(0.75)
  for (const count of [150, 300]) expect(densityOf(count, false)).toEqual({ alpha: 0.6, particles: 0.5 })
  expect(densityOf(0, true)).toEqual({ alpha: 0.6, particles: 0.5 })
})

test('mật độ làm mờ mọi nét vẽ qua bút đã giảm sáng', () => {
  const drawn = recordDraws((painter) => {
    const faint = dimmed(painter, 0.6)
    faint.draw('glow', 0, 0, 10, 10, 0, 0.5)
    faint.line({ x: 0, y: 0 }, { x: 1, y: 0 }, 2, 0)
    faint.sprite('key', 0, 0, 0, { alpha: 0.5 })
  })
  expect(drawn.map(({ alpha }) => alpha)).toEqual([0.3, 0.6, 0.3])
})

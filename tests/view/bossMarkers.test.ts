import { describe, expect, test } from 'vitest'
import { damageEnemy } from '../../src/sim/combat'
import { VIEW } from '../../src/sim/world'
import { bossHealth, edgeArrow } from '../../src/view/bossMarkers'
import { quietWorld } from '../sim/setup'

const view = { x: 100, y: 100, w: VIEW.w, h: VIEW.h }

describe('mũi tên chỉ boss', () => {
  test('boss còn thấy một phần thì không có mũi tên', () => {
    expect(edgeArrow(view, { x: 90, y: 200, radius: 20 })).toBeNull()
  })

  test.each([
    ['trái', { x: 20, y: 280 }, Math.PI],
    ['phải', { x: 900, y: 280 }, 0],
    ['trên', { x: 420, y: 20 }, -Math.PI / 2],
    ['dưới', { x: 420, y: 520 }, Math.PI / 2],
  ])('boss ở bên %s: mũi tên sát mép, chỉ về boss', (_, boss, angle) => {
    const arrow = edgeArrow(view, { ...boss, radius: 20 })!

    expect(arrow.angle).toBeCloseTo(angle)
    expect(arrow.x).toBeGreaterThan(0)
    expect(arrow.x).toBeLessThan(VIEW.w)
    expect(arrow.y).toBeGreaterThan(0)
    expect(arrow.y).toBeLessThan(VIEW.h)
    expect(Math.min(arrow.x, VIEW.w - arrow.x, arrow.y, VIEW.h - arrow.y)).toBeLessThan(30)
  })
})

describe('thanh máu boss', () => {
  test('màn thường không có', () => {
    expect(bossHealth(quietWorld(1))).toBeNull()
  })

  test('hai sư tử chung một thanh, giết một con còn một nửa', () => {
    const world = quietWorld(15)
    expect(bossHealth(world)).toEqual({ name: 'Song Đao Huynh Đệ', ratio: 1 })
    const [first] = world.enemies
    damageEnemy(world, first, first.hp, false)

    expect(bossHealth(world)).toEqual({ name: 'Song Đao Huynh Đệ', ratio: 0.5 })
  })
})

import { describe, expect, test } from 'vitest'
import { drawFall } from '../../src/art/effects/shatter'
import { drawStrike, type EffectPainter, type Strike } from '../../src/art/effects/lightning'
import { BOLT } from '../../src/art/palette'

interface Drawn {
  shape: string
  width: number
  alpha: number
  color?: number
  path?: number[]
}

function record(draw: (painter: EffectPainter) => void): Drawn[] {
  const drawn: Drawn[] = []
  draw({
    draw: (shape, _x, _y, width, _height, color, alpha = 1) => drawn.push({ shape, width, alpha, color }),
    line: (from, to, width, color, alpha = 1) => drawn.push({ shape: 'line', width, alpha, color, path: [from.x, from.y, to.x, to.y] }),
    sprite: (key, _frame, _x, _y, options) => drawn.push({ shape: key, width: 0, alpha: options?.alpha ?? 1 }),
  })
  return drawn
}

const VIEW = { x: 0, y: 0, w: 640, h: 360 }

const isFlash = ({ shape, width }: Drawn) =>
  shape === 'glow' || shape === 'soft' || shape === 'square' || (shape === 'diamond' && width >= 20)

function strike(form: Strike['form'], age = 0.05): Strike {
  return { from: { x: 100, y: 100 }, points: [{ x: 160, y: 120 }, { x: 220, y: 90 }], form, age, seed: 7 }
}

const lightning = (level: Strike['form'], reduceFlash: boolean, age?: number) =>
  record((painter) => drawStrike(painter, strike(level, age), VIEW, reduceFlash))

const CORE_WIDTH = { 1: 1.6, 2: 2, 3: 2.4, 4: 2.8 }

describe.each([1, 2, 3, 4] as const)('sét cấp %i', (level) => {
  const full = lightning(level, false)
  const reduced = lightning(level, true)
  const isCore = ({ shape, width, color }: Drawn) => shape === 'line' && color === BOLT.core && width === CORE_WIDTH[level]

  test('mọi độ sáng ngoài lõi tia sét giảm còn 35%, lõi giữ nguyên', () => {
    expect(reduced).toHaveLength(full.length)
    expect(full.filter(isCore).length).toBeGreaterThan(0)
    reduced.forEach((drawn, index) => expect(drawn.alpha).toBeCloseTo(full[index].alpha * (isCore(full[index]) ? 1 : 0.35)))
  })

  test('giảm chớp sáng thì mỗi tia giữ một hình suốt đời tia', () => {
    const shapes = (reduceFlash: boolean, age: number) =>
      lightning(level, reduceFlash, age).filter(({ shape }) => shape === 'line').map(({ path }) => path)
    expect(shapes(true, 0.2)).toEqual(shapes(true, 0.07))
    expect(shapes(false, 0.2)).not.toEqual(shapes(false, 0.07))
  })
})

test('cấp cao hơn thì sét dày đặc hơn', () => {
  const sizes = ([1, 2, 3, 4] as const).map((level) => lightning(level, false).length)
  expect(sizes).toEqual([...sizes].sort((a, b) => a - b))
  expect(new Set(sizes).size).toBe(4)
})

test('mọi ánh sáng lúc quái ngã cũng giảm còn 35%', () => {
  const fall = (reduceFlash: boolean) =>
    record((painter) =>
      drawFall(painter, { key: 'thoPhi-kim', x: 0, y: 0, originY: 0.9, tall: 45, flip: false, color: 0xffffff, age: 0.02 }, reduceFlash),
    ).filter(isFlash)
  const full = fall(false)
  expect(full.length).toBeGreaterThan(0)
  fall(true).forEach((drawn, index) => expect(drawn.alpha).toBeCloseTo(full[index].alpha * 0.35))
})

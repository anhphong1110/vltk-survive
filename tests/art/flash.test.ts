import { describe, expect, test } from 'vitest'
import { drawShatter } from '../../src/art/effects/shatter'
import { drawStrike, type EffectPainter, type Strike } from '../../src/art/effects/lightning'

interface Drawn {
  shape: string
  width: number
  alpha: number
}

function record(draw: (painter: EffectPainter) => void): Drawn[] {
  const drawn: Drawn[] = []
  draw({
    draw: (shape, _x, _y, width, _height, _color, alpha = 1) => drawn.push({ shape, width, alpha }),
    line: (_from, _to, width, _color, alpha = 1) => drawn.push({ shape: 'line', width, alpha }),
    sprite: (key, _frame, _x, _y, options) => drawn.push({ shape: key, width: 0, alpha: options?.alpha ?? 1 }),
  })
  return drawn
}

const VIEW = { x: 0, y: 0, w: 640, h: 360 }

const isFlash = ({ shape, width }: Drawn) =>
  shape === 'glow' || shape === 'soft' || shape === 'square' || (shape === 'diamond' && width >= 20)

function strike(level: Strike['level']): Strike {
  return { from: { x: 100, y: 100 }, points: [{ x: 160, y: 120 }, { x: 220, y: 90 }], level, age: 0.05, seed: 7 }
}

const lightning = (level: Strike['level'], reduceFlash: boolean) =>
  record((painter) => drawStrike(painter, strike(level), VIEW, reduceFlash))

describe.each([1, 2, 3, 4] as const)('sét cấp %i', (level) => {
  const full = lightning(level, false)
  const reduced = lightning(level, true)
  const flashes = (drawn: Drawn[]) => drawn.filter(isFlash)

  test('giảm chớp sáng còn 35% cho quầng sáng và ánh chớp', () => {
    expect(reduced).toHaveLength(full.length)
    expect(flashes(full).length).toBeGreaterThan(0)
    flashes(reduced).forEach((drawn, index) => expect(drawn.alpha).toBeCloseTo(flashes(full)[index].alpha * 0.35))
  })

  test('lõi tia sét giữ nguyên độ sáng để vẫn nhìn thấy đòn', () => {
    const cores = (drawn: Drawn[]) => drawn.filter(({ shape }) => shape === 'line').map(({ alpha }) => alpha)
    expect(cores(reduced)).toEqual(cores(full))
  })
})

test('cấp cao hơn thì sét dày đặc hơn', () => {
  const sizes = ([1, 2, 3, 4] as const).map((level) => lightning(level, false).length)
  expect(sizes).toEqual([...sizes].sort((a, b) => a - b))
  expect(new Set(sizes).size).toBe(4)
})

test('chớp lúc chum vỡ cũng giảm còn 35%', () => {
  const shatter = (reduceFlash: boolean) =>
    record((painter) => drawShatter(painter, { key: 'chumTinh', shards: 5, x: 0, y: 0, color: 0xffffff, age: 0.02, seed: 3 }, reduceFlash))
      .filter(isFlash)
  const full = shatter(false).slice(0, 7)
  shatter(true).slice(0, 7).forEach((drawn, index) => expect(drawn.alpha).toBeCloseTo(full[index].alpha * 0.35))
})

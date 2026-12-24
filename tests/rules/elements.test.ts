import { describe, expect, test } from 'vitest'
import { ELEMENTS, type Element } from '../../src/data/types'
import { generates, overcomes } from '../../src/rules/elements'
import { createRng } from '../../src/rules/rng'

describe('ngũ hành', () => {
  test.each<[Element, Element]>([['kim', 'thuy'], ['thuy', 'moc'], ['moc', 'hoa'], ['hoa', 'tho'], ['tho', 'kim']])('%s sinh %s', (a, b) => {
    expect(generates(a, b)).toBe(true)
    expect(generates(b, a)).toBe(false)
  })

  test.each<[Element, Element]>([['kim', 'moc'], ['moc', 'tho'], ['tho', 'thuy'], ['thuy', 'hoa'], ['hoa', 'kim']])('%s khắc %s', (a, b) => {
    expect(overcomes(a, b)).toBe(true)
    expect(overcomes(b, a)).toBe(false)
  })

  test('mỗi hành sinh đúng một hành và khắc đúng một hành', () => {
    for (const a of ELEMENTS) {
      expect(ELEMENTS.filter((b) => generates(a, b))).toHaveLength(1)
      expect(ELEMENTS.filter((b) => overcomes(a, b))).toHaveLength(1)
    }
  })
})

describe('rng', () => {
  test('cùng seed cho cùng chuỗi', () => {
    const a = createRng(7)
    const b = createRng(7)
    expect([a.next(), a.next()]).toEqual([b.next(), b.next()])
  })

  test('int và pick nằm trong phạm vi và đạt mọi giá trị', () => {
    const rng = createRng(1)
    const ints = new Set(Array.from({ length: 200 }, () => rng.int(4)))
    const picks = new Set(Array.from({ length: 200 }, () => rng.pick(ELEMENTS)))
    expect([...ints].sort()).toEqual([0, 1, 2, 3])
    expect(picks).toEqual(new Set(ELEMENTS))
  })
})

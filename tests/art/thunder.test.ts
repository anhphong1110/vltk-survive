import { describe, expect, test } from 'vitest'
import { AURA_COLORS, drawBuffAuras } from '../../src/art/effects/buffAura'
import { EFFECTS } from '../../src/art/effects'
import { drawSkyStrike } from '../../src/art/effects/talisman'
import { highlight, type EffectFrame } from '../../src/art/effects/frame'
import { drawBurstLayer } from '../../src/art/effects/layers'
import { STRIKE_ART_LIFE } from '../../src/art/effects/strike'
import { BOLT } from '../../src/art/palette'
import { BUFFS, type BuffId } from '../../src/data/buffs'
import { skillById } from '../../src/data/skills'
import type { Form } from '../../src/rules/form'
import { castPoints, frameOf, recordDraws, type Drawn } from './recorder'

const FORMS: readonly Form[] = [1, 2, 3, 4]
const THUNDER = ['lienLoi', 'loiTrong', 'tranPhu', 'thienKiep']
const AGES = [0.02, 0.05, 0.2]
const LIMIT_AGES = [0, ...AGES, 0.3, 0.35]
const LARGE = ['glow', 'soft', 'halo', 'disc', 'square', 'ring', 'talisman']
const PALETTE = [BOLT.core, BOLT.mid, BOLT.glow, highlight(BOLT.glow)]

const cast = (id: string, form: Form, overrides: Partial<EffectFrame> = {}, reduceFlash = false) => {
  const skill = skillById(id)
  return recordDraws((painter) => EFFECTS[skill.behavior](painter, frameOf(skill, form, overrides), reduceFlash))
}

const shapesOf = (drawn: Drawn[]) => drawn.map(({ shape }) => shape).sort().join()

describe.each(THUNDER)('%s', (id) => {
  test('bốn hình dạng khác nhau và hình sau nhiều nét hơn', () => {
    for (const age of [0.05, 0.12, 0.2]) {
      const drawn = FORMS.map((form) => cast(id, form, { age, points: castPoints(skillById(id), form).slice(0, 2) }))
      expect(new Set(drawn.map(shapesOf)).size).toBe(4)
      const strokes = drawn.map((list) => list.length)
      for (const form of [1, 2, 3]) expect(strokes[form], `tuổi ${age}`).toBeGreaterThan(strokes[form - 1])
    }
  })

  test('đủ ba lớp sét: quầng ngoài mờ, thân vàng, lõi trắng', () => {
    for (const form of FORMS) {
      const drawn = cast(id, form, { age: 0.05 })
      const blurred = drawn.filter(({ shape, color }) => (shape === 'soft' || shape === 'halo') && color === BOLT.glow)
      const stroke = (color: number) => drawn.filter((one) => (one.shape === 'line' || one.shape === 'ring') && one.color === color)
      expect(blurred.length, `quầng ${form}`).toBeGreaterThan(0)
      expect(stroke(BOLT.mid).length, `thân ${form}`).toBeGreaterThan(0)
      expect(stroke(BOLT.core).length, `lõi ${form}`).toBeGreaterThan(0)
    }
  })

  test('giảm hạt thì ít nét hơn nhưng không mất lớp nào', () => {
    const full = cast(id, 4, { age: 0.12 })
    const thin = cast(id, 4, { age: 0.12, particles: 0.5 })
    expect(thin.length).toBeLessThan(full.length)
    for (const color of [BOLT.glow, BOLT.mid, BOLT.core]) expect(thin.map((one) => one.color)).toContain(color)
  })

  test('chỉ dùng bảng màu sét', () => {
    for (const form of FORMS) {
      for (const age of LIMIT_AGES) {
        for (const one of cast(id, form, { age })) expect(PALETTE, `${one.shape} tuổi ${age}`).toContain(one.color)
      }
    }
  })

  test('số lệnh vẽ có giới hạn', () => {
    for (const form of FORMS) {
      for (const age of LIMIT_AGES) {
        expect(cast(id, form, { age }).length).toBeLessThanOrEqual(id === 'lienLoi' ? 400 : 160)
        if (id !== 'lienLoi') expect(cast(id, form, { age, points: castPoints(skillById(id), form) }).length).toBeLessThanOrEqual(320)
      }
    }
  })
})

const expectWeakened = (full: Drawn[], reduced: Drawn[]) => {
  const large = ({ shape, width, height }: Drawn) => LARGE.includes(shape) && Math.max(width, height) >= 12
  expect(reduced.filter(large).length).toBe(full.filter(large).length)
  expect(full.filter(large).length).toBeGreaterThan(0)
  reduced.filter(large).forEach((one, index) => expect(one.alpha).toBeLessThanOrEqual(full.filter(large)[index].alpha * 0.35 + 1e-9))
}

test('giảm chớp làm yếu mọi mảng sáng lớn', () => {
  for (const id of THUNDER) {
    for (const form of FORMS) {
      for (const age of AGES) expectWeakened(cast(id, form, { age }), cast(id, form, { age }, true))
    }
  }
  const sky = (reduceFlash: boolean) =>
    recordDraws((painter) => drawSkyStrike(painter, frameOf(skillById('tranPhu'), 1, { age: 0.05 }), reduceFlash))
  expectWeakened(sky(false), sky(true))
  const auras = (reduceFlash: boolean) =>
    recordDraws((painter) => drawBuffAuras(painter, { x: 0, y: 0 }, 10, BUFFS.map(({ id }) => id), 1, reduceFlash))
  expectWeakened(auras(false), auras(true))
})

test('quầng nổ cấp 4 chỉ tắt dần trong suốt đời một đòn', () => {
  let previous = Infinity
  for (let age = 0; age < STRIKE_ART_LIFE; age += 1 / 60) {
    const frame = frameOf(skillById('tranPhu'), 4, { age })
    const { alpha } = recordDraws((painter) => drawBurstLayer(painter, frame, false)).find(({ shape }) => shape === 'glow')!
    expect(alpha, `tuổi ${age.toFixed(2)}`).toBeLessThanOrEqual(previous)
    previous = alpha
  }
})

describe('vòng sáng buff', () => {
  test('giảm hạt thì bớt dấu, dấu còn lại không đổi chỗ', () => {
    for (const { id } of BUFFS) {
      const draw = (particles: number) =>
        recordDraws((painter) => drawBuffAuras(painter, { x: 0, y: 0 }, 10, [id], 1.3, false, particles))
      const full = draw(1).map((one) => JSON.stringify(one))
      const thin = draw(0.5).map((one) => JSON.stringify(one))
      expect(thin.length).toBeLessThan(full.length)
      for (const one of thin) expect(full).toContain(one)
    }
  })

  const HERO_RADIUS = 10
  const aura = (ids: BuffId[], time = 1.3) =>
    recordDraws((painter) => drawBuffAuras(painter, { x: 100, y: 200 }, HERO_RADIUS, ids, time, false))
  const widest = (id: BuffId) => Math.max(...aura([id]).filter(({ shape }) => shape === 'ring').map(({ width }) => width))

  test('mỗi buff một màu, một cỡ vòng và một dấu riêng', () => {
    const ids = BUFFS.map(({ id }) => id)
    expect(new Set(ids.map((id) => AURA_COLORS[id])).size).toBe(3)
    for (const id of ids) for (const one of aura([id])) expect(one.color).toBe(AURA_COLORS[id])
    expect(widest('tuLoi')).toBeLessThan(widest('trongTran') - 8)
    expect(widest('trongTran')).toBeLessThan(widest('hoThanPhu') - 8)
    expect(new Set(ids.map((id) => shapesOf(aura([id])))).size).toBe(3)
    expect(aura(ids)).toHaveLength(ids.reduce((sum, id) => sum + aura([id]).length, 0))
    expect(aura([])).toHaveLength(0)
  })

  test('chỉ nằm quanh chân, không phủ lên người', () => {
    for (const time of [0, 0.37, 1.3, 2.91]) {
      for (const one of aura(BUFFS.map(({ id }) => id), time)) {
        expect(one.shape).not.toBe('disc')
        const tops = one.ends ? one.ends.map(({ y }) => y) : [one.y - one.height / 2]
        expect(Math.min(...tops)).toBeGreaterThanOrEqual(200 - HERO_RADIUS * 2.5)
      }
    }
  })
})

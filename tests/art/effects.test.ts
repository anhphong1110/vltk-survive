import { describe, expect, test } from 'vitest'
import { highlight, type EffectFrame, type Level } from '../../src/art/effects/frame'
import { CAST_ART, EFFECTS, drawBlock, drawPounce } from '../../src/art/effects'
import { SKILL_GLYPHS } from '../../src/art/effects/motifs'
import { ELEMENT_COLORS } from '../../src/art/palette'
import { elementOfSect } from '../../src/data/sects'
import { SKILLS, skillById } from '../../src/data/skills'
import type { Behavior, SkillDef } from '../../src/data/types'
import { castPoints, frameOf, recordDraws, reachOf, type Drawn } from './recorder'

const LEVELS: readonly Level[] = [1, 2, 3, 4]
const BEHAVIORS = Object.keys(EFFECTS) as Behavior[]
const PER_IMPACT_LIMIT = 48
const PER_CAST_LIMIT = 240
const AGE = 0.2
const LIGHTNING = 'lienLoi'

const draw = (skill: SkillDef, level: Level, reduceFlash = false, overrides: Partial<EffectFrame> = {}) =>
  recordDraws((painter) => EFFECTS[skill.behavior](painter, frameOf(skill, level, { age: AGE, ...overrides }), reduceFlash))

const shapesOf = (drawn: Drawn[]) => drawn.map(({ shape }) => shape).sort().join()

const colorOf = (skill: SkillDef) => ELEMENT_COLORS[elementOfSect(skill.sect)]

const total = (drawn: Drawn[]) => drawn.reduce((sum, { alpha }) => sum + alpha, 0)

test('mỗi chiêu có hình riêng trong cùng một kiểu', () => {
  for (const skill of SKILLS) expect(SKILL_GLYPHS, skill.id).toHaveProperty(skill.id)
  for (const behavior of BEHAVIORS) {
    const glyphs = SKILLS.filter((skill) => skill.behavior === behavior).map((skill) => SKILL_GLYPHS[skill.id])
    expect(new Set(glyphs).size, behavior).toBe(glyphs.length)
  }
})

describe.each(BEHAVIORS)('hiệu ứng %s', (behavior) => {
  const skills = SKILLS.filter((skill) => skill.behavior === behavior)

  describe.each(skills.map((skill) => [skill.id, skill] as const))('%s', (id, skill) => {
    test('vẽ được ở cả bốn cấp, mỗi cấp một hình', () => {
      const shapes = LEVELS.map((level) => shapesOf(draw(skill, level)))
      for (const shape of shapes) expect(shape).not.toBe('')
      for (const level of [1, 2, 3]) expect(shapes[level]).not.toBe(shapes[level - 1])
    })

    test.runIf(id !== LIGHTNING)('màu theo hành', () => {
      const color = colorOf(skill)
      for (const level of LEVELS) {
        for (const drawn of draw(skill, level)) expect([color, highlight(color)]).toContain(drawn.color)
      }
    })

    test.runIf(id !== LIGHTNING)('phần vẽ khớp bán kính mô phỏng', () => {
      for (const level of LEVELS) {
        const frame = frameOf(skill, level)
        const extent = Math.max(...draw(skill, level).map((drawn) => reachOf(drawn, frame)))
        expect(extent).toBeLessThanOrEqual(frame.radius * 1.05)
        if (behavior !== 'summon') expect(extent).toBeGreaterThanOrEqual(frame.radius * 0.8)
      }
    })

    test('giảm chớp sáng làm tối đi', () => {
      for (const level of LEVELS) {
        const full = draw(skill, level)
        const reduced = draw(skill, level, true)
        expect(total(reduced)).toBeLessThan(total(full))
      }
    })

    test.runIf(id !== LIGHTNING)('số lệnh vẽ có giới hạn', () => {
      for (const level of LEVELS) {
        for (const age of [0, 0.05, AGE, 0.3]) expect(draw(skill, level, false, { age }).length).toBeLessThanOrEqual(PER_IMPACT_LIMIT)
      }
    })

    test.runIf(id !== LIGHTNING && (behavior === 'strike' || behavior === 'chain'))('cả lần tung nhiều điểm vẫn có giới hạn và khác hình theo cấp', () => {
      const casts = LEVELS.map((level) => {
        const points = castPoints(skill, level)
        for (const age of [0, 0.05, AGE, 0.35]) expect(draw(skill, level, false, { age, points }).length).toBeLessThanOrEqual(PER_CAST_LIMIT)
        return shapesOf(draw(skill, level, false, { points }))
      })
      for (const level of [1, 2, 3]) expect(casts[level]).not.toBe(casts[level - 1])
    })
  })
})

test('giảm chớp sáng làm tối cả hình tia sét trời', () => {
  const skill = skillById('thienKiep')
  const bolt = (level: Level, reduceFlash: boolean) => draw(skill, level, reduceFlash).find(({ shape }) => shape === 'skyBolt')!
  for (const level of LEVELS) expect(bolt(level, true).alpha).toBeCloseTo(bolt(level, false).alpha * 0.35)
})

test('báo quay đầu theo hướng đứng và hướng vồ', () => {
  const skill = skillById('goiBao')
  const leopard = (drawn: Drawn[]) => drawn.find(({ shape }) => shape === 'leopard')!.width
  expect(leopard(draw(skill, 1, false, { heading: 0 }))).toBeGreaterThan(0)
  expect(leopard(draw(skill, 1, false, { heading: Math.PI }))).toBeLessThan(0)
  const pounce = (fromX: number) => {
    const frame = frameOf(skill, 1)
    return leopard(recordDraws((painter) => drawPounce(painter, { ...frame, points: [{ x: fromX, y: frame.y }] }, false)))
  }
  expect(pounce(0)).toBeGreaterThan(0)
  expect(pounce(1000)).toBeLessThan(0)
})

test('búa và mưa đao rơi mà không thành sét', () => {
  for (const [id, glyph] of [['lacChuy', 'hammer'], ['manThienVu', 'blade']]) {
    const falling = draw(skillById(id), 1, false, { age: 0.03 })
    expect(falling.map(({ shape }) => shape)).toContain(glyph)
    expect(falling.map(({ shape }) => shape)).not.toContain('line')
  }
})

describe.each([
  ['đòn thú', drawPounce, skillById('goiBao')],
  ['khiên đỡ', drawBlock, skillById('thietBich')],
] as const)('%s', (_name, art, skill) => {
  const run = (level: Level, reduceFlash = false) => recordDraws((painter) => art(painter, frameOf(skill, level, { age: 0.1 }), reduceFlash))

  test('đổi hình theo cấp, đúng màu, đúng tầm, tối đi khi giảm chớp', () => {
    const color = colorOf(skill)
    for (const level of LEVELS) {
      const drawn = run(level)
      const { radius } = frameOf(skill, level)
      expect(Math.max(...drawn.map((one) => reachOf(one, frameOf(skill, level))))).toBeLessThanOrEqual(radius * 1.05)
      for (const one of drawn) expect([color, highlight(color)]).toContain(one.color)
      expect(total(run(level, true))).toBeLessThan(total(drawn))
      if (level > 1) expect(shapesOf(drawn)).not.toBe(shapesOf(run((level - 1) as Level)))
    }
  })
})

test('chỉ nova, chain và strike vẽ lúc tung chiêu, còn lại chỉ chớp nhỏ', () => {
  for (const behavior of ['nova', 'chain', 'strike'] as const) expect(CAST_ART[behavior].draw).toBe(EFFECTS[behavior])
  expect(CAST_ART.zone.draw).not.toBe(EFFECTS.zone)
})

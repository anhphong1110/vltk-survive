import { describe, expect, test } from 'vitest'
import { SKILLS, skillById } from '../../src/data/skills'
import { formOf, type SkillRank } from '../../src/rules/form'

describe('cấp chiêu và hình dạng', () => {
  test.each([[1, 1], [3, 1], [4, 2], [6, 2], [7, 3], [9, 3], [10, 4]])('cấp %i có hình dạng %i', (level, form) => {
    expect(formOf(level as SkillRank)).toBe(form)
  })

  test('mọi chiêu có 10 cấp, sát thương tăng ở từng cấp', () => {
    for (const { levels } of SKILLS) {
      expect(levels).toHaveLength(10)
      for (let i = 1; i < 10; i++) expect(levels[i].damage).toBeGreaterThan(levels[i - 1].damage)
    }
  })

  test('Thiên Tế Tấn Lôi: mốc cấp 1, 4, 7, 10', () => {
    const { levels } = skillById('lienLoi')
    expect([0, 3, 6, 9].map((i) => levels[i].damage)).toEqual([14, 19.6, 28, 39.2])
    expect([0, 2, 3, 9].map((i) => levels[i].count)).toEqual([5, 5, 7, 7])
  })
})

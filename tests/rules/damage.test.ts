import { describe, expect, test } from 'vitest'
import { CHARACTERS } from '../../src/data/characters'
import type { ModeId } from '../../src/data/types'
import { computeBuild, type OwnedSkill } from '../../src/rules/build'
import { damageTaken, hitDamage, type HitContext } from '../../src/rules/damage'
import type { Rng } from '../../src/rules/rng'

const rolls = (value: number): Rng => ({ next: () => value, int: () => 0, pick: (items) => items[0] })
const noCrit = rolls(0.99)
const skill: OwnedSkill = { skillId: 'lienLoi', level: 1 }
const ctx: HitContext = { distance: 0, targetElement: 'tho', targetSlowed: false }

function buildFor(characterId: string, mode: ModeId = 'dungHop', skills: OwnedSkill[] = [], items: string[] = []) {
  const character = CHARACTERS.find((c) => c.id === characterId)!
  return computeBuild(character, mode, skills, items)
}

describe('hitDamage', () => {
  test('lấy sát thương theo cấp chiêu', () => {
    const build = buildFor('lucTranNhac')
    expect(hitDamage(skill, build, ctx, noCrit)).toEqual({ amount: 14, crit: false })
    expect(hitDamage({ ...skill, level: 10 }, build, ctx, noCrit).amount).toBe(39.2)
  })

  test('tương khắc nhân đúng 1.25', () => {
    const build = buildFor('lucTranNhac')
    const plain = hitDamage(skill, build, ctx, noCrit).amount
    expect(hitDamage(skill, build, { ...ctx, targetElement: 'thuy' }, noCrit).amount).toBe(plain * 1.25)
  })

  test('các phần cộng gộp với nhau, tương khắc nhân sau cùng', () => {
    const build = buildFor('toYen', 'dungHop', [{ ...skill, level: 10 }, { skillId: 'luuSa', level: 1 }, { skillId: 'phaoLoi', level: 1 }], ['daMaiSac'])
    const target: HitContext = { ...ctx, distance: 300, targetElement: 'thuy' }
    expect(hitDamage(skill, build, target, noCrit).amount).toBeCloseTo(14 * (1 + 0.08 + 0.1 + 0.08 + 0.5) * 1.25)
  })

  test('chí mạng nhân đôi', () => {
    const build = buildFor('lucTranNhac')
    expect(hitDamage(skill, build, ctx, rolls(0.049))).toEqual({ amount: 28, crit: true })
    expect(hitDamage(skill, build, ctx, rolls(0.05)).crit).toBe(false)
  })

  test.each([
    [0, 14],
    [150, 17.5],
    [300, 21],
    [900, 21],
  ])('xạ kích ở %i px', (distance, amount) => {
    expect(hitDamage(skill, buildFor('toYen'), { ...ctx, distance }, noCrit).amount).toBeCloseTo(amount)
  })

  test('hàn kích thêm 25% chí mạng lên mục tiêu đang chậm', () => {
    const build = buildFor('bachSuong')
    expect(hitDamage(skill, build, { ...ctx, targetSlowed: true }, rolls(0.29)).crit).toBe(true)
    expect(hitDamage(skill, build, { ...ctx, targetSlowed: true }, rolls(0.31)).crit).toBe(false)
    expect(hitDamage(skill, build, ctx, rolls(0.29)).crit).toBe(false)
  })

  test('Loạn Võ không có nội công', () => {
    expect(hitDamage(skill, buildFor('toYen', 'loanVo'), { ...ctx, distance: 300 }, noCrit).amount).toBe(14)
    expect(hitDamage(skill, buildFor('bachSuong', 'loanVo'), { ...ctx, targetSlowed: true }, rolls(0.2)).crit).toBe(false)
  })
})

describe('damageTaken', () => {
  test.each([
    [10, 0, 10],
    [10, 20, 5],
    [0.5, 50, 1],
  ])('damageTaken(%d, %d)', (raw, armor, taken) => {
    expect(damageTaken(raw, armor)).toBe(taken)
  })
})

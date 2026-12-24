import { describe, expect, test } from 'vitest'
import { CHARACTERS } from '../../src/data/characters'
import { ITEMS } from '../../src/data/items'
import type { Stats } from '../../src/data/types'
import { computeBuild, type OwnedSkill } from '../../src/rules/build'

const own = (...ids: string[]): OwnedSkill[] => ids.map((skillId) => ({ skillId, level: 1 }))
const character = CHARACTERS[0]

describe('cộng hưởng', () => {
  test.each([
    [['lienLoi', 'lienLoi'], 0.1],
    [['lienLoi', 'lienLoi', 'tranPhu', 'loiTrong'], 0.25],
    [['lienLoi', 'lienLoi', 'tranPhu', 'loiTrong', 'thienKiep', 'thienKiep'], 0.5],
  ])('cộng hưởng Dung Hợp %j', (ids, bonus) => {
    expect(computeBuild(character, 'dungHop', own(...ids), []).resonance).toEqual({ huyenLoi: bonus })
  })

  test('một chiêu không có cộng hưởng, phái nhân vật không tính', () => {
    expect(computeBuild(character, 'dungHop', own('lienLoi'), []).resonance).toEqual({})
  })
})

describe('chế độ', () => {
  test('Loạn Võ không cộng hưởng, không nội công, vẫn tương sinh', () => {
    const build = computeBuild(character, 'loanVo', own('chanChungKich', 'chanChungKich', 'nguyetNha'), [])
    expect(build.resonance).toEqual({})
    expect(build.neigong).toBeNull()
    expect(build.generation).toBe(0.08)
  })

  test('Chính Tông không tương sinh, có nội công', () => {
    const build = computeBuild(character, 'chinhTong', own('chanChungKich', 'nguyetNha'), [])
    expect(build.generation).toBe(0)
    expect(build.neigong).toBe('phanDon')
  })
})

describe('tương sinh', () => {
  test.each([
    [['chanChungKich', 'nguyetNha'], 0.08],
    [['chanChungKich', 'docVu'], 0],
    [['chanChungKich', 'nguyetNha', 'docVu', 'phaoLoi', 'lienLoi'], 0.4],
  ])('%j', (ids, bonus) => {
    expect(computeBuild(character, 'dungHop', own(...ids), []).generation).toBe(bonus)
  })
})

describe('chỉ số', () => {
  test('gốc theo nhân vật', () => {
    expect(computeBuild(character, 'dungHop', [], []).stats).toEqual({
      ...character.base,
      damage: 100,
      crit: 0.05,
      leech: 0,
      dashCooldown: 3,
      luck: 0,
    })
  })

  test('trang bị cộng chỉ số và cộng dồn khi mua trùng', () => {
    const { stats } = computeBuild(character, 'dungHop', [], ['daMaiSac', 'daMaiSac', 'aoVaiTho'])
    expect(stats.damage).toBe(116)
    expect(stats.armor).toBe(character.base.armor + 2)
  })

  test('hồi khinh công không xuống dưới 1 giây', () => {
    const feathers = Array<string>(20).fill('longHac')
    expect(computeBuild(character, 'dungHop', [], feathers).stats.dashCooldown).toBe(1)
  })

  test('20 món, mỗi món 1-2 chỉ số, phủ hết chỉ số, giá như chiêu', () => {
    expect(ITEMS).toHaveLength(20)
    expect(new Set(ITEMS.map((item) => item.id)).size).toBe(20)
    const covered = new Set<keyof Stats>()
    for (const item of ITEMS) {
      const keys = Object.keys(item.modifiers) as (keyof Stats)[]
      expect(keys.length).toBeGreaterThanOrEqual(1)
      expect(keys.length).toBeLessThanOrEqual(2)
      expect(item.price).toBeGreaterThanOrEqual(45)
      expect(item.price).toBeLessThanOrEqual(75)
      for (const key of keys) covered.add(key)
    }
    expect(covered.size).toBe(10)
  })
})

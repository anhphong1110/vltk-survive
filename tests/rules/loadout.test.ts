import { describe, expect, test } from 'vitest'
import type { OwnedSkill } from '../../src/rules/build'
import { addSkill, mergeAt } from '../../src/rules/loadout'

const own = (...ids: string[]): OwnedSkill[] => ids.map((skillId) => ({ skillId, level: 1 }))
const full = () => own('lienLoi', 'tranPhu', 'loiTrong', 'thienKiep', 'luuSa', 'saBao')

describe('addSkill', () => {
  test('còn ô thì thêm vào cuối, không tự ghép', () => {
    const owned = own('lienLoi')
    expect(addSkill(owned, { skillId: 'lienLoi', level: 1 })).toEqual(own('lienLoi', 'lienLoi'))
    expect(owned).toEqual(own('lienLoi'))
  })

  test('đủ ô nhưng ghép được thì vẫn mua được', () => {
    const owned = full()
    expect(addSkill(owned, { skillId: 'lienLoi', level: 1 })).toContainEqual({ skillId: 'lienLoi', level: 2 })
    expect(addSkill(owned, { skillId: 'vuDan', level: 1 })).toBeNull()
    expect(owned).toEqual(full())
  })

  test('đủ ô, khác cấp hoặc đã cấp 4 thì báo đầy', () => {
    expect(addSkill(full(), { skillId: 'lienLoi', level: 2 })).toBeNull()
    const maxed: OwnedSkill[] = [{ skillId: 'lienLoi', level: 4 }, ...full().slice(1)]
    expect(addSkill(maxed, { skillId: 'lienLoi', level: 4 })).toBeNull()
  })
})

describe('mergeAt', () => {
  test('chiêu ghép nằm ở ô thấp hơn, ô kia khép lại', () => {
    const owned = own('tranPhu', 'lienLoi', 'loiTrong', 'lienLoi', 'luuSa')
    const merged = [
      { skillId: 'tranPhu', level: 1 },
      { skillId: 'lienLoi', level: 2 },
      { skillId: 'loiTrong', level: 1 },
      { skillId: 'luuSa', level: 1 },
    ]
    expect(mergeAt(owned, 1, 3)).toEqual(merged)
    expect(mergeAt(owned, 3, 1)).toEqual(merged)
    expect(owned).toEqual(own('tranPhu', 'lienLoi', 'loiTrong', 'lienLoi', 'luuSa'))
  })

  test('không ghép quá cấp 4', () => {
    const pair: OwnedSkill[] = [{ skillId: 'lienLoi', level: 4 }, { skillId: 'lienLoi', level: 4 }]
    expect(mergeAt(pair, 0, 1)).toBeNull()
  })

  test.each<[string, OwnedSkill[], number, number]>([
    ['cùng một ô', own('lienLoi', 'lienLoi'), 0, 0],
    ['khác chiêu', own('lienLoi', 'tranPhu'), 0, 1],
    ['khác cấp', [{ skillId: 'lienLoi', level: 1 }, { skillId: 'lienLoi', level: 2 }], 0, 1],
    ['ô trống', own('lienLoi'), 0, 1],
  ])('từ chối %s', (_, owned, a, b) => {
    expect(mergeAt(owned, a, b)).toBeNull()
  })
})

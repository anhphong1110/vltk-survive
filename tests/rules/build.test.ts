import { describe, expect, test } from 'vitest'
import { CHARACTERS } from '../../src/data/characters'
import { computeBuild, type OwnedSkill } from '../../src/rules/build'

const own = (...ids: string[]): OwnedSkill[] => ids.map((skillId) => ({ skillId, level: 1 }))
const character = CHARACTERS[0]

describe('cộng hưởng', () => {
  test('tính theo tổng cấp chiêu cùng phái', () => {
    const skills: OwnedSkill[] = [
      { skillId: 'lienLoi', level: 7 },
      { skillId: 'tranPhu', level: 3 },
      { skillId: 'nguyetNha', level: 9 },
    ]
    expect(computeBuild(character, 'dungHop', skills, []).resonance).toEqual({ huyenLoi: 0.1 })
  })

  test('một chiêu cấp 1 không có cộng hưởng, phái nhân vật không tính', () => {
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

  test('trang bị cộng chỉ số', () => {
    const { stats } = computeBuild(character, 'dungHop', [], ['canGoTao', 'aoVaiTho'])
    expect(stats.damage).toBe(108)
    expect(stats.armor).toBe(character.base.armor + 2)
  })

  test('hồi khinh công không xuống dưới 1 giây', () => {
    const boots = Array<string>(5).fill('longHacBuocGoi')
    expect(computeBuild(character, 'dungHop', [], boots).stats.dashCooldown).toBe(1)
  })
})

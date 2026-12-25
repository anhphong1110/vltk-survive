import { describe, expect, test } from 'vitest'
import { GEAR, gearById } from '../../src/data/gear'
import { GEAR_SETS } from '../../src/data/gearSets'
import { GEAR_SLOTS } from '../../src/data/types'
import { computeBuild } from '../../src/rules/build'
import type { Worn } from '../../src/rules/gear'
import { activeLinks, evaluateGear, linkState } from '../../src/rules/gearSets'
import { characterById } from '../../src/data/characters'

const [thienLoi, huyenVu] = GEAR_SETS
const wear = (...ids: string[]): Worn => Object.fromEntries(ids.map((id) => [gearById(id).slot, id]))
const full = (set: (typeof GEAR_SETS)[number]) => wear(...set.pieceIds)
const mixed = wear(...thienLoi.pieceIds.slice(0, 3), ...huyenVu.pieceIds.slice(3))

describe('liên kết ngũ hành', () => {
  test('đổi trang sức ảnh hưởng cả liên kết sang vũ khí', () => {
    const loop = { weapon: 'kim', robe: 'thuy', hat: 'moc', boots: 'hoa', charm: 'tho' } as const
    expect(new Set(activeLinks(loop))).toEqual(new Set(GEAR_SLOTS))
    expect(new Set(activeLinks({ ...loop, charm: 'hoa' }))).toEqual(new Set(['robe', 'hat', 'boots']))
    expect(activeLinks({ weapon: 'kim', hat: 'thuy' })).toEqual([])
  })

  test('khắc thì khóa, không sinh hoặc thiếu món trước thì chưa mở', () => {
    expect(linkState({ weapon: 'moc', robe: 'tho' }, 'robe')).toBe('locked')
    expect(linkState({ weapon: 'tho', robe: 'moc' }, 'robe')).toBe('closed')
    expect(linkState({ robe: 'moc' }, 'robe')).toBe('closed')
    expect(linkState({ weapon: 'thuy', robe: 'moc' }, 'robe')).toBe('open')
  })
})

describe('đồ bộ', () => {
  test('mọi món đều có hành và dòng ẩn, mỗi bộ đủ năm vị trí', () => {
    expect(GEAR.filter((gear) => !gear.element || !gear.hidden)).toEqual([])
    expect(GEAR_SETS.map((set) => set.id)).toEqual(['thienLoi', 'huyenVu'])
    for (const set of GEAR_SETS) {
      expect(set.pieceIds.map((id) => gearById(id).slot)).toEqual([...GEAR_SLOTS])
      expect(set.pieceIds.map((id) => gearById(id).setId)).toEqual(set.pieceIds.map(() => set.id))
    }
  })

  test('mốc bộ cộng dồn theo số món đang mặc', () => {
    const counted = [1, 2, 3, 4, 5].map((count) => evaluateGear(wear(...thienLoi.pieceIds.slice(0, count))).effects)
    expect(counted).toEqual([
      [],
      ['dienManh'],
      ['dienManh', 'sietNay'],
      ['dienManh', 'sietNay', 'loiKich'],
      ['dienManh', 'sietNay', 'loiKich', 'giangThe'],
    ])
    expect(evaluateGear(full(huyenVu)).effects).toEqual(['phanChan', 'khienDa', 'tranThe'])
  })

  test('5/5 đổi sang 3+2 nhận đúng hai nhóm thưởng rồi đổi lại như cũ', () => {
    const before = evaluateGear(full(thienLoi))
    const split = evaluateGear(mixed)
    expect(split.counts).toEqual({ thienLoi: 3, huyenVu: 2 })
    expect(split.effects).toEqual(['dienManh', 'sietNay'])
    expect(split.stats.armor).toBe(3)
    expect(evaluateGear(full(thienLoi))).toEqual(before)
  })

  test('chỉ số thêm là dòng ẩn đang mở cộng mốc bộ, không kèm chỉ số gốc', () => {
    const bonus = evaluateGear(full(huyenVu))
    expect(bonus.links).toEqual(['hat', 'boots', 'charm'])
    expect(bonus.stats).toEqual({ armor: 3, range: 5, speed: 6, hp: 15 })
    expect(evaluateGear({})).toEqual({ counts: {}, links: [], stats: {}, effects: [] })
  })

  test('tháo một món mất mốc bộ và dòng ẩn của món kế bên', () => {
    const { boots, ...rest } = full(thienLoi)
    const without = evaluateGear(rest)
    expect(boots).toBeDefined()
    expect(without.effects).not.toContain('giangThe')
    expect(without.links).toEqual(['robe', 'hat'])
    expect(without.stats.dashCooldown).toBeUndefined()
  })

  test('build cộng thưởng vào chỉ số bằng đúng evaluateGear', () => {
    const character = characterById('truongCo')
    const worn = full(huyenVu)
    const build = computeBuild(character, 'chinhTong', [], Object.values(worn))
    const bare = character.base
    expect(build.gear).toEqual(evaluateGear(worn))
    expect(build.stats.armor).toBe(bare.armor + 5 + 3)
    expect(build.stats.hp).toBe(bare.hp + 15 + 15)
  })
})

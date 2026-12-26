import { describe, expect, test } from 'vitest'
import { BOSS_STATS } from '../../src/data/bosses'
import { CHARACTERS } from '../../src/data/characters'
import { ENEMIES } from '../../src/data/enemies'
import { treeOf } from '../../src/data/trees'
import { SLOT_IDS, SLOT_KIND, type SlotId } from '../../src/data/trees/types'
import { spawnMix, waveDef } from '../../src/data/waves'
import { computeBuild } from '../../src/rules/build'
import { buffsOf, learnSlot, perksOf, skillsOf, slotStatus, treeCost, upgradeCost, type Learned } from '../../src/rules/tree'

const tree = treeOf('huyenLoi')
const PLENTY = 1_000_000

const missing = (slot: SlotId, learned: Learned = {}) => slotStatus(tree, slot, learned, PLENTY).missing
const prices = (slot: SlotId, levels: number) => Array.from({ length: levels }, (_, level) => upgradeCost(slot, level))

function learnEverything(exp: number) {
  let state = { learned: {} as Learned, exp }
  for (let bought = true; bought; ) {
    bought = false
    for (const slot of SLOT_IDS) {
      const next = learnSlot(tree, slot, state.learned, state.exp)
      if (next) [state, bought] = [next, true]
    }
  }
  return state
}

describe('cây Huyền Lôi', () => {
  test('hai lối Phong và Phù, mỗi ô một mã', () => {
    expect(tree.lanes).toEqual({ a: 'Phong', b: 'Phù' })
    expect(tree.nodes).toEqual({
      root: 'lienLoi',
      sharedBuff: 'tuLoi',
      skillA: 'loiTrong',
      buffA: 'trongTran',
      perkA: 'duAm',
      skillB: 'tranPhu',
      buffB: 'hoThanPhu',
      perkB: 'danLoi',
      ultimate: 'thienKiep',
    })
  })

  test('phái chưa có cây thì ném lỗi', () => {
    expect(() => treeOf('thietSon')).toThrow()
  })
})

describe('giá', () => {
  test.each([
    ['root', 'skill', [60, 75, 95, 120, 150, 190, 240, 305, 380, 480]],
    ['sharedBuff', 'buff', [100, 150, 225, 340, 505]],
    ['perkA', 'perk', [350, 475, 640, 860, 1165]],
    ['ultimate', 'ultimate', [600, 640, 685, 735, 785, 840, 900, 965, 1030, 1105]],
  ] as const)('bảng giá đúng kế hoạch: %s', (slot, kind, expected) => {
    expect(SLOT_KIND[slot]).toBe(kind)
    expect(prices(slot, expected.length)).toEqual(expected)
    expect(slotStatus(tree, slot, {}, 0).max).toBe(expected.length)
  })

  test('cả cây tốn 25450', () => {
    expect(treeCost(tree)).toBe(25450)
  })
})

describe('điều kiện mở', () => {
  test('ô khóa nêu đúng điều kiện còn thiếu', () => {
    expect(missing('buffA')).toEqual([{ slots: ['skillA'], level: 4 }])
    expect(missing('ultimate')).toEqual([{ slots: ['perkA', 'perkB'], level: 2 }])
    expect(missing('root')).toEqual([])
  })

  test.each([
    ['sharedBuff', 'root', 2],
    ['skillA', 'root', 4],
    ['skillB', 'root', 4],
    ['buffA', 'skillA', 4],
    ['buffB', 'skillB', 4],
    ['perkA', 'buffA', 2],
    ['perkB', 'buffB', 2],
  ] as const)('mốc mở: %s cần %s cấp %i', (slot, needed, level) => {
    expect(missing(slot, { [needed]: level - 1 })).toEqual([{ slots: [needed], level }])
    expect(missing(slot, { [needed]: level })).toEqual([])
  })

  test.each(['perkA', 'perkB'] as const)('tuyệt chiêu mở bằng %s cấp 2', (perk) => {
    expect(slotStatus(tree, 'ultimate', { [perk]: 1 }, PLENTY).canLearn).toBe(false)
    expect(slotStatus(tree, 'ultimate', { [perk]: 2 }, PLENTY).canLearn).toBe(true)
  })
})

describe('học', () => {
  test('chiêu gốc có sẵn cấp 1', () => {
    expect(slotStatus(tree, 'root', {}, 75)).toEqual({ level: 1, max: 10, cost: 75, missing: [], canLearn: true })
    expect(learnSlot(tree, 'root', {}, 80)).toEqual({ learned: { root: 2 }, exp: 5 })
  })

  test('thiếu kinh nghiệm, đã tối đa hoặc còn khóa thì learnSlot trả null', () => {
    expect(learnSlot(tree, 'root', {}, 74)).toBeNull()
    expect(learnSlot(tree, 'root', { root: 10 }, PLENTY)).toBeNull()
    expect(slotStatus(tree, 'root', { root: 10 }, PLENTY)).toMatchObject({ cost: null, canLearn: false })
    expect(learnSlot(tree, 'skillA', {}, PLENTY)).toBeNull()
  })

  test('không sửa dữ liệu đầu vào', () => {
    const learned = Object.freeze({ root: 2 })
    expect(learnSlot(tree, 'sharedBuff', learned, 100)).toEqual({ learned: { root: 2, sharedBuff: 1 }, exp: 0 })
    expect(learned).toEqual({ root: 2 })
  })

  test('đủ kinh nghiệm thì học được trọn cây đúng 25450', () => {
    const { learned, exp } = learnEverything(25450)
    expect(exp).toBe(0)
    for (const slot of SLOT_IDS) expect(learned[slot], slot).toBe(slotStatus(tree, slot, {}, 0).max)
  })
})

describe('thứ đã học', () => {
  test('mới vào chỉ có chiêu gốc', () => {
    expect(skillsOf(tree, {})).toEqual([{ skillId: 'lienLoi', level: 1 }])
    expect(perksOf(tree, {})).toEqual({})
    expect(buffsOf(tree, {})).toEqual([])
  })

  test('chiêu, cường hóa và buff theo cấp, đúng thứ tự', () => {
    const learned = { ultimate: 1, skillB: 3, skillA: 5, root: 7, perkB: 2, buffB: 4, sharedBuff: 1 }
    expect(skillsOf(tree, learned)).toEqual([
      { skillId: 'lienLoi', level: 7 },
      { skillId: 'loiTrong', level: 5 },
      { skillId: 'tranPhu', level: 3 },
      { skillId: 'thienKiep', level: 1 },
    ])
    expect(perksOf(tree, learned)).toEqual({ danLoi: 2 })
    expect(buffsOf(tree, learned)).toEqual([
      { id: 'tuLoi', level: 1 },
      { id: 'hoThanPhu', level: 4 },
    ])
  })
})

describe('cộng hưởng theo cây', () => {
  test.each([
    [{ root: 5, skillA: 4 }, undefined],
    [{ root: 6, skillA: 4 }, 0.1],
    [{ root: 10, skillA: 10 }, 0.25],
    [{ root: 10, skillA: 10, skillB: 10 }, 0.5],
  ])('tổng cấp chiêu %j, buff và cường hóa không tính', (learned: Learned, bonus) => {
    const support = { sharedBuff: 5, buffA: 5, buffB: 5, perkA: 5, perkB: 5 }
    const all = { ...learned, ...support }
    const build = computeBuild(CHARACTERS[0], 'chinhTong', skillsOf(tree, all), [], perksOf(tree, all))
    expect(build.resonance.huyenLoi).toBe(bonus)
  })
})

describe('nhịp 20 màn', () => {
  const KILL_SHARE = 0.85
  const BOSS_WAVE_SECONDS = 45
  const EXTRA_SPAWNS = 8

  function waveExp(wave: number): number {
    const { duration, spawnRate, boss } = waveDef(wave)
    const members = spawnMix(wave).map(({ kind, weight }) => ({ kind, share: weight * ENEMIES[kind].groupSize }))
    const total = members.reduce((sum, { share }) => sum + share, 0)
    const average = members.reduce((sum, { kind, share }) => sum + share * ENEMIES[kind].exp, 0) / total
    const kills = KILL_SHARE * (spawnRate * (duration ?? BOSS_WAVE_SECONDS) + EXTRA_SPAWNS)
    return kills * average + (boss ? BOSS_STATS[boss].exp * BOSS_STATS[boss].count : 0)
  }

  const expAfter = (last: number) => Array.from({ length: last }, (_, i) => waveExp(i + 1)).reduce((a, b) => a + b, 0)
  const waveAffording = (cost: number) => Array.from({ length: 20 }, (_, i) => i + 1).find((wave) => expAfter(wave) >= cost)

  test('sau màn 4 đủ buff chung và một chiêu nhánh cấp 4', () => {
    expect(Math.round(expAfter(4))).toBe(746)
  })

  test.each([
    ['tối thiểu', 2315, 8],
    ['thường', 3935, 11],
  ])('mở tuyệt chiêu mức %s (%i) ở màn %i', (_, cost, wave) => {
    expect(waveAffording(cost)).toBe(wave)
  })

  test('sau màn 19 mua được 60 đến 70% cây', () => {
    const share = expAfter(19) / treeCost(tree)
    expect(share).toBeGreaterThanOrEqual(0.6)
    expect(share).toBeLessThanOrEqual(0.7)
  })
})

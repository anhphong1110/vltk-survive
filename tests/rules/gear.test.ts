import { describe, expect, test } from 'vitest'
import { GEAR, gearById, gearPrice } from '../../src/data/gear'
import { GEAR_SLOTS } from '../../src/data/types'
import { compareGear } from '../../src/rules/gear'
import { openShop, rarityChances, rerollPrice } from '../../src/rules/shop'
import { createRng } from '../../src/rules/rng'
import { buy, finishWave, nextWave, toggleLock } from '../../src/sim/run'
import { clearedWorld, inShop, offer } from '../sim/runs'

const offersOver = (visits: number, wave: number, worn = {}, luck = 0) => {
  const rng = createRng(1)
  return Array.from({ length: visits }, () => openShop(null, { wave, luck, worn }, rng).offers)
}

describe('danh mục trang bị', () => {
  test('25 món, mỗi chỗ 2 thường 2 quý 1 hiếm, mỗi chỗ ít nhất hai hướng chỉ số', () => {
    expect(new Set(GEAR.map((gear) => gear.id)).size).toBe(25)
    for (const slot of GEAR_SLOTS) {
      const pieces = GEAR.filter((gear) => gear.slot === slot)
      expect(pieces.map((gear) => gear.rarity).sort()).toEqual(['hiem', 'quy', 'quy', 'thuong', 'thuong'])
      expect(new Set(pieces.flatMap((gear) => Object.keys(gear.modifiers))).size).toBeGreaterThanOrEqual(2)
    }
  })

  test('giá theo bậc và giá đổi hàng', () => {
    expect([gearPrice('thuong'), gearPrice('quy'), gearPrice('hiem')]).toEqual([60, 180, 500])
    expect([rerollPrice(1, 0), rerollPrice(1, 1), rerollPrice(5, 2)]).toEqual([13, 23, 45])
  })
})

describe('bày hàng', () => {
  test('tỉ lệ bậc theo màn và may mắn, có trần', () => {
    expect(rarityChances(1, 0)).toEqual({ hiem: 0, quy: 0.1, thuong: 0.9 })
    expect(rarityChances(3, 10).hiem).toBeCloseTo(0.07)
    expect(rarityChances(3, 10).quy).toBeCloseTo(0.27)
    expect(rarityChances(50, 0)).toEqual({ hiem: 0.25, quy: 0.5, thuong: 0.25 })
  })

  test('một lượt không trùng nhau và không bày món đang mặc', () => {
    const worn = { weapon: 'canGoTao', robe: 'aoVaiTho' }
    for (const offers of offersOver(200, 1, worn)) {
      const ids = offers.map((each) => each.gearId)
      expect(new Set(ids).size).toBe(4)
      expect(ids).not.toContain('canGoTao')
      expect(ids).not.toContain('aoVaiTho')
    }
  })

  test('mặc đủ đồ hiếm thì vẫn bày đủ bốn món khác nhau', () => {
    const worn = Object.fromEntries(GEAR.filter((gear) => gear.rarity === 'hiem').map((gear) => [gear.slot, gear.id]))
    for (const offers of offersOver(200, 20, worn)) {
      expect(new Set(offers.map((each) => each.gearId)).size).toBe(4)
      expect(offers.map((each) => gearById(each.gearId).rarity)).not.toContain('hiem')
    }
  })

  test('hàng khóa còn nguyên ở lần nghỉ sau', () => {
    const run = toggleLock(inShop(), 2)!
    const battle = nextWave(run)
    const next = finishWave(battle, clearedWorld(battle))
    expect(next.shop!.offers[2]).toEqual(run.shop!.offers[2])
    expect(next.shop!.offers.filter((each) => each.gearId === run.shop!.offers[2].gearId)).toHaveLength(1)
  })
})

describe('mua và thay đồ', () => {
  test('mua món mới thay món cũ và nhận nửa giá món cũ', () => {
    const run = inShop({ gold: 100, worn: { weapon: 'canGoTao' } }, [offer({ gearId: 'dayQuanTay' })])
    const after = buy(run, 0)!
    expect(after.worn).toEqual({ weapon: 'dayQuanTay' })
    expect(after.gold).toBe(100 - 60 + 30)
    expect(after.shop!.offers[0]).toMatchObject({ sold: true, locked: false })
    expect(buy(after, 0)).toBeNull()
  })

  test('đủ tiền nhờ tiền bán món cũ thì vẫn mua được', () => {
    const offers = [offer({ gearId: 'canSatNguoi', price: 180 })]
    expect(buy(inShop({ gold: 150, worn: { weapon: 'canGoTao' } }, offers), 0)!.gold).toBe(0)
    expect(buy(inShop({ gold: 149, worn: { weapon: 'canGoTao' } }, offers), 0)).toBeNull()
  })

  test('so sánh nêu cả chỉ số mất đi', () => {
    expect(compareGear(gearById('dayQuanTay'), gearById('canGoTao'))).toEqual([
      { stat: 'damage', from: 8, to: 0 },
      { stat: 'attackSpeed', from: 0, to: 8 },
    ])
    expect(compareGear(gearById('canGoTao'), null)).toEqual([{ stat: 'damage', from: 0, to: 8 }])
  })
})

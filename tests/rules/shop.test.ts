import { describe, expect, test } from 'vitest'
import { itemById } from '../../src/data/items'
import { SKILLS, skillById } from '../../src/data/skills'
import { createRng } from '../../src/rules/rng'
import { openShop, rerollPrice, sellPrice, type Offer, type ShopContext } from '../../src/rules/shop'

const context = (overrides: Partial<ShopContext> = {}): ShopContext => ({
  mode: 'dungHop',
  sect: 'huyenLoi',
  wave: 1,
  luck: 0,
  ...overrides,
})

function drawOffers(ctx: ShopContext, visits: number, seed = 1): Offer[] {
  const rng = createRng(seed)
  return Array.from({ length: visits }, () => openShop(null, ctx, rng).offers).flat()
}

const skillOffers = (offers: Offer[]) => offers.filter((offer) => offer.kind === 'skill')
const share = (offers: Offer[], matches: (offer: Offer) => boolean) => offers.filter(matches).length / offers.length

describe('hàng trong tiệm', () => {
  test('luôn có 4 món, chưa khóa, chưa bán', () => {
    const rng = createRng(2)
    for (let visit = 0; visit < 100; visit++) {
      const shop = openShop(null, context(), rng)
      expect(shop.offers).toHaveLength(4)
      expect(shop.rerolls).toBe(0)
      expect(shop.offers.every((offer) => !offer.locked && !offer.sold)).toBe(true)
    }
  })

  test('khoảng 60% chiêu, 40% trang bị', () => {
    const ratio = share(drawOffers(context(), 1000), (offer) => offer.kind === 'skill')
    expect(ratio).toBeGreaterThan(0.57)
    expect(ratio).toBeLessThan(0.63)
  })

  test('Chính Tông chỉ bán chiêu phái mình', () => {
    const offers = skillOffers(drawOffers(context({ mode: 'chinhTong' }), 500))
    expect(offers.every((offer) => skillById(offer.id).sect === 'huyenLoi')).toBe(true)
    expect(new Set(offers.map((offer) => offer.id)).size).toBe(4)
  })

  test('Dung Hợp bán một nửa chiêu phái mình', () => {
    const offers = skillOffers(drawOffers(context(), 1000)).slice(0, 2000)
    expect(offers).toHaveLength(2000)
    const ratio = share(offers, (offer) => skillById(offer.id).sect === 'huyenLoi')
    expect(ratio).toBeGreaterThan(0.45)
    expect(ratio).toBeLessThan(0.55)
    expect(new Set(offers.map((offer) => offer.id)).size).toBe(SKILLS.length)
  })

  test('Loạn Võ bán đủ 40 chiêu, không ưu tiên phái mình', () => {
    const offers = skillOffers(drawOffers(context({ mode: 'loanVo' }), 1000))
    expect(new Set(offers.map((offer) => offer.id)).size).toBe(40)
    expect(share(offers, (offer) => skillById(offer.id).sect === 'huyenLoi')).toBeLessThan(0.15)
  })

  test('giá chiêu gấp đôi mỗi cấp, trang bị luôn cấp 1', () => {
    for (const offer of drawOffers(context({ wave: 20, luck: 100 }), 200)) {
      if (offer.kind === 'skill') {
        expect(offer.price).toBe(skillById(offer.id).price * 2 ** (offer.level - 1))
      } else {
        expect(offer.level).toBe(1)
        expect(offer.price).toBe(itemById(offer.id).price)
      }
    }
  })
})

describe('cấp chiêu trong tiệm', () => {
  test.each([
    { wave: 1, luck: 0, second: 0, third: 0 },
    { wave: 5, luck: 0, second: 0.08, third: 0 },
    { wave: 1, luck: 20, second: 0.1, third: 0 },
    { wave: 7, luck: 100, second: 0.35, third: 0 },
    { wave: 8, luck: 100, second: 0.2625, third: 0.0875 },
    { wave: 20, luck: 0, second: 0.2625, third: 0.0875 },
  ])('màn $wave, may mắn $luck', ({ wave, luck, second, third }) => {
    const offers = skillOffers(drawOffers(context({ wave, luck }), 4000))
    expect(share(offers, (offer) => offer.level === 2)).toBeCloseTo(second, 1.7)
    expect(share(offers, (offer) => offer.level === 3)).toBeCloseTo(third, 1.7)
    expect(offers.some((offer) => offer.level === 4)).toBe(false)
    if (second === 0) expect(offers.every((offer) => offer.level === 1)).toBe(true)
    if (third === 0) expect(offers.every((offer) => offer.level < 3)).toBe(true)
  })
})

describe('khóa món', () => {
  test('món khóa chưa bán giữ nguyên ô, các ô khác đổi mới', () => {
    const rng = createRng(3)
    const first = openShop(null, context(), rng)
    const prev = {
      rerolls: 3,
      offers: first.offers.map((offer, slot) => ({ ...offer, locked: slot === 1 || slot === 2, sold: slot === 2 })),
    }
    const snapshot = structuredClone(prev)
    const next = openShop(prev, context(), createRng(4))
    const fresh = openShop(null, context(), createRng(4))

    expect(next.offers).toEqual([fresh.offers[0], prev.offers[1], fresh.offers[1], fresh.offers[2]])
    expect(next.rerolls).toBe(0)
    expect(prev).toEqual(snapshot)
    expect(next.offers[1]).not.toBe(prev.offers[1])
  })
})

describe('giá', () => {
  test.each([
    [1, 0, 2],
    [2, 0, 3],
    [5, 2, 8],
    [20, 3, 18],
  ])('đổi hàng màn %i sau %i lần', (wave, rerolls, price) => {
    expect(rerollPrice(wave, rerolls)).toBe(price)
  })

  test('bán chiêu được nửa giá mua', () => {
    expect(sellPrice({ skillId: 'thietBich', level: 1 })).toBe(25)
    expect(sellPrice({ skillId: 'thietBich', level: 4 })).toBe(200)
  })
})

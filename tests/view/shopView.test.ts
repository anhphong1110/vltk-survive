import { describe, expect, test } from 'vitest'
import { shopView } from '../../src/view/shopView'
import { inShop, offer } from '../sim/runs'

const skill = (skillId: string, level: 1 | 2 | 3 | 4 = 1) => ({ skillId, level })

describe('món trong tiệm', () => {
  test('tên, mô tả, giá và nút mua theo tiền đang có', () => {
    const run = inShop({ coins: 20 }, [offer(), offer({ kind: 'item', id: 'giayCo', price: 18 }), offer({ price: 36 }), offer({ sold: true })])
    const { offers } = shopView(run)
    expect(offers[0]).toMatchObject({ name: 'Liên Lôi', kind: 'Huyền Lôi Quán · cấp 1', description: 'Sét nảy', price: 18, buyLabel: 'Mua', canBuy: true, canLock: true })
    expect(offers[1]).toMatchObject({ name: 'Giày Cỏ', kind: 'Trang bị', description: 'Tốc chạy +12', canBuy: true })
    expect(offers[2]).toMatchObject({ buyLabel: 'Thiếu bạc', canBuy: false })
    expect(offers[3]).toMatchObject({ buyLabel: 'Đã bán', canBuy: false, canLock: false })
  })

  test('chỉ số phần trăm và số âm hiện đúng', () => {
    const run = inShop({}, [offer({ kind: 'item', id: 'xaCapDaDe' }), offer({ kind: 'item', id: 'ngocHuyetDu' })])
    const [boots, gem] = shopView(run).offers
    expect(boots.description).toBe('Tốc chạy +8 · Hồi khinh công -0,2 giây')
    expect(gem.description).toBe('Hút máu +0,4% · Máu +15')
  })

  test('đủ 6 ô mà không ghép được thì báo đầy ô', () => {
    const skills = Array.from({ length: 6 }, () => skill('tranPhu'))
    const view = shopView(inShop({ coins: 100, skills }, [offer(), offer({ id: 'tranPhu' })]))
    expect(view.offers[0]).toMatchObject({ buyLabel: 'Đầy ô', canBuy: false })
    expect(view.offers[1]).toMatchObject({ buyLabel: 'Mua', canBuy: true })
  })
})

describe('ô chiêu', () => {
  test('luôn 6 ô, có giá bán và ô để ghép', () => {
    const { slots } = shopView(inShop({ skills: [skill('lienLoi'), skill('tranPhu'), skill('lienLoi')] }))
    expect(slots).toHaveLength(6)
    expect(slots[0]).toMatchObject({ name: 'Liên Lôi', kind: 'Huyền Lôi · cấp 1', sellPrice: 9, mergeWith: 2 })
    expect(slots[1]).toMatchObject({ name: 'Trấn Phù', mergeWith: null })
    expect(slots[2]).toMatchObject({ mergeWith: 0 })
    expect(slots[3]).toBeNull()
  })

  test('chiêu cuối cùng không bán được', () => {
    expect(shopView(inShop()).slots[0]!.sellPrice).toBeNull()
  })
})

describe('cộng hưởng và tương sinh', () => {
  const skills = [skill('lienLoi'), skill('tranPhu'), skill('vanDinh'), skill('nguyetNha')]

  test('mốc theo từng phái và các cặp hành đang sinh nhau', () => {
    const view = shopView(inShop({ skills: [skill('lienLoi', 4), skill('tranPhu', 4), skill('vanDinh', 4), skill('nguyetNha', 2), skill('lienLoi', 2)] }))
    expect(view.resonance).toEqual(['Huyền Lôi Quán 10/20 · +10%', 'Thiết Sơn Môn 4/10 · chưa có', 'Hàn Nguyệt Các 2/10 · chưa có'])
    expect(view.generation).toEqual(['Thổ sinh Kim', 'Kim sinh Thủy', 'Tổng +16% sát thương'])
  })

  test('mốc cuối là tối đa', () => {
    const eight = Array.from({ length: 8 }, () => skill('lienLoi', 4))
    expect(shopView(inShop({ skills: eight })).resonance).toEqual(['Huyền Lôi Quán 32/30 · +50%'])
  })

  test('chế độ không dùng thì nói rõ', () => {
    expect(shopView(inShop({ skills, mode: 'chinhTong' })).generation).toEqual(['Chính Tông không có tương sinh'])
    expect(shopView(inShop({ skills, mode: 'loanVo' })).resonance).toEqual(['Loạn Võ không có cộng hưởng'])
  })
})

describe('đổi hàng và vào màn', () => {
  test('giá đổi và màn kế tiếp', () => {
    expect(shopView(inShop({ coins: 2, items: ['giayCo'] }))).toMatchObject({
      wave: 1,
      coins: 2,
      itemCount: 1,
      rerollPrice: 2,
      canReroll: true,
    })
    expect(shopView(inShop({ coins: 1 })).canReroll).toBe(false)
    const locked = Array.from({ length: 4 }, () => offer({ locked: true }))
    expect(shopView(inShop({ coins: 100 }, locked)).canReroll).toBe(false)
  })
})

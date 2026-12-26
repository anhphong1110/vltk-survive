import { describe, expect, test } from 'vitest'
import { shopInfoView } from '../../src/view/shopInfoView'
import { inShop } from '../sim/runs'

const run = () => inShop({ worn: { robe: 'aoBongDay', weapon: 'canGoTao' }, relics: ['hoPhuHacLam'] })

describe('bảng thông tin trong tiệm', () => {
  test('chỉ số hiện tại đã tính trang bị', () => {
    expect(shopInfoView(run()).stats).toEqual([
      'Máu 115',
      'Giáp 1',
      'Sát thương 108%',
      'Tốc đánh 100%',
      'Tầm đánh 110%',
      'Tốc chạy 165',
      'Chí mạng 5%',
      'Hút máu 0%',
      'Hồi khinh công 3 giây',
      'May mắn 0',
    ])
  })

  test('bảo vật đang mang kèm mô tả', () => {
    expect(shopInfoView(run()).relics).toEqual([
      { id: 'hoPhuHacLam', name: 'Hổ Phù Hắc Lâm', description: 'Cứ 12 giây gọi hai lâu la đánh giúp' },
    ])
    expect(shopInfoView(inShop()).relics).toEqual([])
  })

  test('bí kíp đã chọn kèm tác dụng', () => {
    const [first] = shopInfoView(inShop({ manuals: ['tuDien'] })).manuals
    expect(first.name).toBe('Tụ Điện')
    expect(first.effect).toContain('Thiên Tế Tấn Lôi')
    expect(shopInfoView(inShop()).manuals).toEqual([])
  })

  test('mốc bộ đang đạt liệt kê theo bộ', () => {
    expect(shopInfoView(run()).sets).toEqual([
      { title: 'Thiên Lôi 1/5', tiers: [] },
      { title: 'Huyền Vũ 1/5', tiers: [] },
    ])
    const paired = inShop({ worn: { robe: 'giapDaTrau', weapon: 'canGoTao' } })
    expect(shopInfoView(paired).sets).toEqual([{ title: 'Huyền Vũ 2/5', tiers: ['2: Giáp +3'] }])
  })

  test('tương khắc đọc từ luật', () => {    expect(shopInfoView(run()).counter).toEqual([
      'Chiêu đánh quái thuộc hành bị khắc gây +25% sát thương.',
      'Kim khắc Mộc · Mộc khắc Thổ · Thổ khắc Thủy · Thủy khắc Hỏa · Hỏa khắc Kim',
    ])
  })

  test('cộng hưởng theo cấp chiêu, quá mốc cuối thì báo tối đa', () => {
    expect(shopInfoView(inShop()).resonance).toEqual(['Huyền Lôi Quán 1/10 · chưa có'])
    expect(shopInfoView(inShop({ learned: { root: 10, skillA: 4 } })).resonance).toEqual(['Huyền Lôi Quán 14/20 · +10%'])
    const maxed = { root: 10, skillA: 10, skillB: 10, ultimate: 2 }
    expect(shopInfoView(inShop({ learned: maxed })).resonance).toEqual(['Huyền Lôi Quán · tối đa · +50%'])
  })
})

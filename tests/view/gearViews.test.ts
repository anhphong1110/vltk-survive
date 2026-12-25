import { describe, expect, test } from 'vitest'
import { GEAR_SETS } from '../../src/data/gearSets'
import { gearById } from '../../src/data/gear'
import { buy } from '../../src/sim/run'
import { gearPreview } from '../../src/view/gearPreviewView'
import { shopView } from '../../src/view/shopView'
import { equipTrainingSet } from '../../src/sim/trainingGear'
import { startTraining, createBattle } from '../../src/sim/run'
import { trainingGearView } from '../../src/view/trainingGearView'
import { inShop, offer } from '../sim/runs'

const [thienLoi] = GEAR_SETS
const full = Object.fromEntries(thienLoi.pieceIds.map((id) => [gearById(id).slot, id]))
const shop = () => inShop({ worn: full, gold: 60 }, [offer({ gearId: 'canGoTao' })])

describe('thẻ món và ô đang mặc', () => {
  test('nêu hành, mốc bộ sắp đổi và dòng ẩn sẽ được mất', () => {
    expect(shopView(shop()).offers[0]).toMatchObject({ setLine: 'Mộc · Huyền Vũ 0→1', shift: 'Mốc −1 · Ẩn −1' })
    expect(shopView(inShop()).offers[1]).toMatchObject({ setLine: 'Mộc · không thuộc bộ', shift: 'Mốc, dòng ẩn không đổi' })
  })

  test('ô đang mặc ghi hành và dòng ẩn mở, khóa hay chưa mở', () => {
    const { worn, sets } = shopView(shop())
    expect(worn[0]).toMatchObject({ element: 'Kim', hidden: 'Chưa mở: Tầm đánh +4%', linked: false })
    expect(worn[1]).toMatchObject({ element: 'Thủy', hidden: 'Mở: Máu +12', linked: true })
    expect(worn[4]).toMatchObject({ hidden: 'Khóa: May mắn +8', linked: false })
    expect(sets).toBe('Thiên Lôi 5/5')
  })
})

describe('xem trước món mua', () => {
  test('nêu đủ mốc bộ, dòng ẩn ở cả món kế bên, lý do khóa và chỉ số đổi', () => {
    const run = shop()
    const preview = gearPreview(run, 0)

    expect(preview.slots).toHaveLength(5)
    expect(preview.slots[0]).toMatchObject({ item: 'Vũ khí · Chuông Gió Đồng (Kim) → Cán Gỗ Táo (Mộc)' })
    expect(preview.slots[0].line).toContain('Khóa (Kim khắc Mộc)')
    expect(preview.slots[1]).toEqual({
      item: 'Áo · Áo Bông Dày (Thủy)',
      line: 'Ẩn: Mở → Chưa mở (Mộc không sinh Thủy) · Máu +12',
      tone: 'loss',
    })
    expect(preview.slots[2]).toMatchObject({ line: 'Ẩn: Mở (Thủy sinh Mộc) · Chí mạng +4%', tone: 'same' })
    expect(preview.sets.map((set) => set.title)).toEqual(['Thiên Lôi 5 → 4/5', 'Huyền Vũ 0 → 1/5'])
    expect(preview.sets[0].tiers[3]).toMatchObject({ tone: 'loss' })
    expect(preview.sets[0].tiers[3].text).toMatch(/^Mất · 5: Thiên Lôi Giáng Thế/)
    expect(preview.sets[0].tiers[0].text).toMatch(/^Giữ · 2:/)
    expect(preview.stats).toContain('Máu 127 → 115')
    expect(run).toEqual(shop())
  })

  test('số xem trước khớp với trận kế tiếp sau khi mua', () => {
    const bought = buy(shop(), 0)!
    const world = createBattle(bought)
    expect(world.hero.maxHp).toBe(115)
    expect(world.build.gear.effects).not.toContain('giangThe')
  })

  test('mua thất bại không đổi gì', () => {
    const run = inShop({ worn: full, gold: 0 }, [offer({ gearId: 'canGoTao', price: 999 })])
    const before = structuredClone(run)
    expect(buy(run, 0)).toBeNull()
    expect(run).toEqual(before)
  })
})

describe('mặc thử ở sân tập', () => {
  test('mỗi chỗ chọn món Thiên Lôi, Huyền Vũ hoặc bỏ trống', () => {
    const view = trainingGearView(equipTrainingSet(startTraining('truongCo', 1), 'huyenVu')!)
    expect(view.rows).toHaveLength(5)
    expect(view.rows[1].choices.map(({ label, selected }) => [label, selected])).toEqual([
      ['Áo Bông Dày', false],
      ['Giáp Da Trâu', true],
      ['Bỏ', false],
    ])
    expect(view.rows[1].hidden).toBe('Áo · Khóa (Mộc khắc Thổ) · Giáp +2')
    expect(view.sets[0].title).toBe('Huyền Vũ 5/5')
    expect(view.sets[0].tiers).toHaveLength(4)
    expect(view.stats).toContain('Máu 125')
  })
})

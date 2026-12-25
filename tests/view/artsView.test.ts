import { describe, expect, test } from 'vitest'
import { learn } from '../../src/sim/arts'
import { startTraining, type Run } from '../../src/sim/run'
import { artsView } from '../../src/view/artsView'
import { inShop } from '../sim/runs'

const slot = (view: ReturnType<typeof artsView>, id: string) => view.slots.find((each) => each.slot === id)!

describe('trang Võ Công', () => {
  test('chín ô, có tên, loại, cấp, tác dụng nay và sau, giá', () => {
    const view = artsView(inShop({ exp: 100 }))
    expect(view.slots).toHaveLength(9)
    expect(slot(view, 'root')).toMatchObject({
      name: 'Liên Lôi',
      kind: 'Chiêu gốc',
      rank: '1/10',
      current: 'Sát thương 14 · hồi 1,3 giây · phạm vi 170 · số lượng 5',
      cost: 75,
      missing: null,
      canLearn: true,
    })
    expect(slot(view, 'root').next).toContain('Sát thương 15,')
    expect(slot(view, 'sharedBuff')).toMatchObject({ current: null, next: 'Sát thương +20% trong 6 giây · hồi 15 giây' })
  })

  test('câu điều kiện thiếu', () => {
    const view = artsView(inShop())
    expect(slot(view, 'skillA').missing).toBe('Cần Liên Lôi cấp 4')
    expect(slot(view, 'ultimate').missing).toBe('Cần Dư Âm hoặc Dẫn Lôi cấp 2')
  })

  test('trạng thái từng ô và đường nối sáng khi ô sau đã mở', () => {
    const view = artsView(inShop({ learned: { root: 4, skillA: 4, buffA: 2, perkA: 2 } }))
    expect(['root', 'skillA', 'perkA', 'skillB', 'buffB', 'ultimate'].map((id) => slot(view, id).state)).toEqual([
      'learned',
      'learned',
      'learned',
      'open',
      'locked',
      'open',
    ])
    const open = view.links.filter((link) => link.open).map((link) => `${link.from}>${link.to}`)
    expect(open).toContain('perkA>ultimate')
    expect(open).not.toContain('perkB>ultimate')
    expect(open).not.toContain('skillB>buffB')
  })

  test('buff đã học nêu nút đang gắn', () => {
    const run = learn(learn(inShop({ exp: 1000 }), 'root')!, 'sharedBuff')!
    const view = artsView(run)
    expect(slot(view, 'sharedBuff')).toMatchObject({ bound: 0, canBind: [false, true] })
    expect(slot(view, 'buffA')).toMatchObject({ bound: null, canBind: [false, false] })
    expect(view.undo).toEqual({ slot: 'sharedBuff', label: 'Hoàn lại Tụ Lôi cấp 1' })
  })

  test('nút hoàn lại nêu đúng ô và cấp sẽ bị bỏ', () => {
    const run = learn(learn(inShop({ exp: 1000 }), 'root')!, 'root')!
    expect(artsView(run).undo).toEqual({ slot: 'root', label: 'Hoàn lại Liên Lôi cấp 3' })
    expect(artsView(inShop()).undo).toBeNull()
  })

  test('cấp 4 của chiêu có hướng phải chọn một trong ba', () => {
    const run = learn(learn(inShop({ exp: 1000 }), 'root')!, 'root')!
    const root = slot(artsView(run), 'root')
    expect(root).toMatchObject({ canLearn: true, pick: 'learn', variant: null })
    expect(root.options.map((option) => [option.name, option.chosen])).toEqual([
      ['Liên Hoàn', false],
      ['Hồi Lôi', false],
      ['Lôi Ấn', false],
    ])
    expect(slot(artsView(run), 'sharedBuff')).toMatchObject({ pick: null, options: [] })
    expect(slot(artsView({ ...run, exp: 0 }), 'root')).toMatchObject({ canLearn: false, pick: 'view' })
  })

  test('đã chọn hướng: ván thường chỉ xem, sân tập được đổi', () => {
    const study = (run: Run) => learn(learn(learn(run, 'root')!, 'root')!, 'root', 'hoiLoi')!
    const chosen = slot(artsView(study(inShop({ exp: 1000 }))), 'root')
    expect(chosen).toMatchObject({ pick: 'view', variant: { id: 'hoiLoi', name: 'Hồi Lôi' } })
    expect(chosen.options.filter((option) => option.chosen).map((option) => option.id)).toEqual(['hoiLoi'])

    const yard = study(startTraining('truongCo', 1))
    expect(slot(artsView(yard), 'root').pick).toBe('switch')
  })
})

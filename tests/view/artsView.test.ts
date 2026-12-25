import { describe, expect, test } from 'vitest'
import { learn } from '../../src/sim/arts'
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
})

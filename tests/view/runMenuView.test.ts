import { describe, expect, test } from 'vitest'
import { runMenuBack, runMenuClick, runMenuPage } from '../../src/view/runMenuView'

const labels = (page: ReturnType<typeof runMenuPage>) => page.buttons.map((button) => button.label)

describe('menu giữa lượt chơi', () => {
  test.each(['battle', 'shop'] as const)('%s: chơi tiếp, Tùy chọn và Về menu, chọn sẵn chơi tiếp', (context) => {
    const page = runMenuPage('root', context)

    expect(labels(page)).toEqual(['Chơi tiếp', 'Tùy chọn', 'Về menu'])
    expect(page.buttons.map((button) => button.action)).toEqual([
      { type: 'resume' },
      { type: 'show', screen: 'settings' },
      { type: 'show', screen: 'confirm' },
    ])
    expect(page.focus).toBe(page.buttons[0].id)
  })

  test('sân tập có thêm nút Võ Công và Trang Bị, bấm ra ngoài khung thì chơi tiếp, về menu không báo mất lượt', () => {
    const page = runMenuPage('root', 'training')
    expect(labels(page)).toEqual(['Chơi tiếp', 'Võ Công', 'Trang Bị', 'Tùy chọn', 'Về menu'])
    expect(page.buttons[2].action).toEqual({ type: 'gear' })
    expect(runMenuClick('root', 'training', false)).toEqual({ type: 'resume' })
    expect(runMenuPage('confirm', 'training').lines.join(' ')).not.toContain('Lượt chơi này sẽ mất')
  })

  test('Về menu phải xác nhận, chọn sẵn ở lại', () => {
    const page = runMenuPage('confirm', 'shop')

    expect(page.buttons.map((button) => button.action)).toEqual([
      { type: 'show', screen: 'root', focus: 'menu' },
      { type: 'leave' },
    ])
    expect(page.focus).toBe(page.buttons[0].id)
    expect(page.lines.join(' ')).toContain('Lượt chơi này sẽ mất')
    expect(page.lines.join(' ')).not.toContain('màn đang dở')
  })

  test('trong trận thì báo quái của màn đang dở không được tính', () => {
    expect(runMenuPage('confirm', 'battle').lines.join(' ')).toContain('Quái đã hạ trong màn đang dở không được tính')
  })

  test('Esc đóng menu ở trang đầu, còn trang con thì lùi một bước', () => {
    expect(runMenuBack('root')).toEqual({ type: 'resume' })
    expect(runMenuBack('settings')).toEqual({ type: 'show', screen: 'root', focus: 'settings' })
    expect(runMenuBack('confirm')).toEqual({ type: 'show', screen: 'root', focus: 'menu' })
  })

  test('chỉ bấm ra ngoài khung ở trang đầu trong trận mới chơi tiếp', () => {
    expect(runMenuClick('root', 'battle', false)).toEqual({ type: 'resume' })
    expect(runMenuClick('root', 'battle', true)).toBeNull()
    expect(runMenuClick('settings', 'battle', false)).toBeNull()
    expect(runMenuClick('confirm', 'battle', false)).toBeNull()
    expect(runMenuClick('root', 'shop', false)).toBeNull()
  })
})

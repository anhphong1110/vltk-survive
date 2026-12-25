import { describe, expect, test } from 'vitest'
import { createProgress } from '../../src/rules/milestones'
import { battleMessage } from '../../src/view/battleMessage'
import { relicSlots } from '../../src/view/milestonesView'
import { relicChoices } from '../../src/view/selectView'
import { quietWorld } from '../sim/setup'

const cleared = (wave: number) => Object.assign(quietWorld(wave), { status: 'cleared' as const })

describe('bảo vật trên giao diện', () => {
  test('thông báo hạ boss ghi món nhận được', () => {
    expect(battleMessage(cleared(5))).toBe('Qua màn 5!\nNhận được Hổ Phù Hắc Lâm\nNhấn Enter hoặc bấm chuột để xem kết quả')
  })

  test('đã mang món đó thì ghi số vàng nhận thay', () => {
    const world = Object.assign(cleared(5), { relics: ['hoPhuHacLam'] })

    expect(battleMessage(world)).toContain('Đã mang Hổ Phù Hắc Lâm · nhận 100 vàng')
  })

  test('màn thường không nhắc bảo vật', () => {
    expect(battleMessage(cleared(1))).toBe('Qua màn 1!\nNhấn Enter hoặc bấm chuột để vào trang Võ Công')
  })

  test('cột mốc có bốn ô, món chưa có ghi boss đang giữ', () => {
    const slots = relicSlots({ ...createProgress(), relics: ['hoPhuHacLam'] })

    expect(slots).toEqual([
      { id: 'hoPhuHacLam', owned: true, title: 'Hổ Phù Hắc Lâm', detail: 'Cứ 12 giây gọi hai lâu la đánh giúp' },
      { id: 'denHongCham', owned: false, title: '???', detail: 'Hồng Đăng Nương Tử giữ món này' },
      { id: 'songDaoKhuyet', owned: false, title: '???', detail: 'Song Đao Huynh Đệ giữ món này' },
      { id: 'matNaVoDien', owned: false, title: '???', detail: 'Vô Diện Tông Sư giữ món này' },
    ])
  })

  test('chọn nhân vật: "Không mang" và các món đang có', () => {
    expect(relicChoices([])).toEqual([{ relic: null, label: 'Không mang' }])
    expect(relicChoices(['hoPhuHacLam'])).toEqual([
      { relic: null, label: 'Không mang' },
      { relic: 'hoPhuHacLam', label: 'Hổ Phù Hắc Lâm' },
    ])
  })
})

import { describe, expect, test } from 'vitest'
import { createProgress } from '../../src/rules/milestones'
import { battleMessage } from '../../src/view/battleMessage'
import { relicSlots } from '../../src/view/milestonesView'
import { quietWorld } from '../sim/setup'

const cleared = (wave: number) => Object.assign(quietWorld(wave), { status: 'cleared' as const })

describe('bảo vật trên giao diện', () => {
  test('thông báo hạ boss ghi món nhận được', () => {
    expect(battleMessage(cleared(5))).toBe(
      'Qua màn 5!\nNhận được Hổ Phù Hắc Lâm\nCứ 12 giây gọi hai lâu la đánh giúp\nNhấn Enter hoặc bấm chuột để vào trang Võ Công',
    )
  })

  test('mỗi trùm sau nói cách dùng, Mặt Nạ cuối ván là kỷ vật', () => {
    expect(battleMessage(cleared(10))).toContain('Nhận được Đèn Hồng Châm\nĐòn chiêu hạ quái có 20% cơ hội bắn ra một vòng kim')
    expect(battleMessage(cleared(15))).toContain('Nhận được Song Đao Khuyết\nMỗi lần ra chiêu đánh có 15% cơ hội ra thêm lần nữa')
    expect(battleMessage(cleared(20))).toBe(
      'Qua màn 20!\nNhận được Mặt Nạ Vô Diện\nKỷ vật trong hành trình này\nNhấn Enter hoặc bấm chuột để xem kết quả',
    )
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
})

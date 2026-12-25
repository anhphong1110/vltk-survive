import { describe, expect, test } from 'vitest'
import { shopInfoView } from '../../src/view/shopInfoView'
import { inShop, offer } from '../sim/runs'

const run = () =>
  inShop(
    {
      characterId: 'haiTrieu',
      skills: [
        { skillId: 'noTrieu', level: 2 },
        { skillId: 'noTrieu', level: 1 },
      ],
      items: ['boKhiHoan', 'aoVaiTho', 'boKhiHoan'],
    },
    [offer({ id: 'lacVuDao' }), offer({ id: 'noTrieu' }), offer({ kind: 'item', id: 'boKhiHoan' }), offer({ id: 'chanChungKich', sold: true })],
  )

describe('bảng thông tin trong tiệm', () => {
  test('chỉ số hiện tại đã tính trang bị', () => {
    expect(shopInfoView(run()).stats).toEqual([
      'Máu 150',
      'Giáp 4',
      'Sát thương 100%',
      'Tốc đánh 95%',
      'Tầm đánh 100%',
      'Tốc chạy 160',
      'Chí mạng 5%',
      'Hút máu 0%',
      'Hồi khinh công 3 giây',
      'May mắn 0',
    ])
  })

  test('trang bị gộp theo tên kèm số lượng', () => {
    expect(shopInfoView(run()).items).toEqual(['Bổ Khí Hoàn ×2', 'Áo Vải Thô ×1'])
  })

  test('tương khắc đọc từ luật', () => {
    expect(shopInfoView(run()).counter).toEqual([
      'Chiêu đánh quái thuộc hành bị khắc gây +25% sát thương.',
      'Kim khắc Mộc · Mộc khắc Thổ · Thổ khắc Thủy · Thủy khắc Hỏa · Hỏa khắc Kim',
    ])
  })

  test('cấp chiêu gồm chiêu đang có và chiêu đang bán, mỗi chiêu một dòng', () => {
    const { skills } = shopInfoView(run())

    expect(skills.map((skill) => skill.name)).toEqual(['Nộ Triều', 'Lạc Vũ Đao'])
    expect(skills[1].levels).toEqual(['12', '16,8 · số lượng 8→12', '24 · làm chậm', '33,6 · nổ thêm 50%'])
  })

  test('cấp 4 nêu phạm vi khi chiêu lớn thêm', () => {
    expect(shopInfoView(run()).skills[0].levels[1]).toBe('22,4 · phạm vi 120→150')
  })

  test('hồi chiêu giảm theo cấp', () => {
    expect(shopInfoView(run()).cooldownNote).toBe('Hồi chiêu so với cấp 1: cấp 4 −5%, cấp 7 −10%, cấp 10 −15%')
  })

  test('chưa có trang bị thì danh sách rỗng', () => {
    expect(shopInfoView(inShop()).items).toEqual([])
  })
})

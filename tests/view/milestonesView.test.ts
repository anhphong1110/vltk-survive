import { describe, expect, test } from 'vitest'
import { createProgress } from '../../src/rules/milestones'
import { milestoneRows, winRows } from '../../src/view/milestonesView'

describe('trang cột mốc', () => {
  test('hiện điều kiện và tiến độ, không vượt mục tiêu', () => {
    const rows = milestoneRows({
      ...createProgress(),
      kills: 420,
      bestWave: { chinhTong: 3, dungHop: 7, loanVo: 0 },
      unlocked: [...createProgress().unlocked, 'toYen'],
    })

    expect(rows.map((row) => [row.name, row.status])).toEqual([
      ['Hồng Lạc', '420/1000 quái'],
      ['Tô Yến', 'Đã mở (chơi được ở chặng sau)'],
      ['Mạc Thanh Đằng', 'Màn 7/10'],
      ['A Linh', 'Chưa đạt'],
      ['Hải Triều', 'Màn 7/15'],
      ['Đoàn Liệt', 'Chưa đạt'],
      ['Sa Mạn', 'Chưa đạt'],
    ])
    expect(rows[0]).toMatchObject({ description: 'Hạ 1.000 quái, tính cộng dồn', unlocked: false })
  })

  test('bảng thắng đủ 10 nhân vật theo 3 chế độ', () => {
    const rows = winRows({ ...createProgress(), wins: { bachSuong: ['chinhTong', 'loanVo'] } })

    expect(rows).toHaveLength(10)
    expect(rows.find((row) => row.name === 'Bạch Sương')).toEqual({ name: 'Bạch Sương', unlocked: true, wins: [true, false, true] })
    expect(rows.find((row) => row.name === 'Sa Mạn')).toEqual({ name: 'Sa Mạn', unlocked: false, wins: [false, false, false] })
  })
})

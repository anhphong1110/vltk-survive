import { describe, expect, test } from 'vitest'
import { STARTING_CHARACTERS } from '../../src/data/milestones'
import { characterCards, playableCards, recordText } from '../../src/view/selectView'

const card = (cards: ReturnType<typeof characterCards>, id: string) => cards.find((candidate) => candidate.id === id)!

describe('kỷ lục theo chế độ', () => {
  test('chưa qua màn nào thì nói rõ, có rồi thì hiện màn xa nhất', () => {
    expect(recordText(0)).toBe('Chưa qua màn nào')
    expect(recordText(7)).toBe('Kỷ lục: qua màn 7')
  })
})

describe('nhân vật chơi được trong bản thử', () => {
  test('chỉ Trương Cổ', () => {
    expect(playableCards('chinhTong', STARTING_CHARACTERS).map((candidate) => candidate.id)).toEqual(['truongCo'])
  })
})

describe('chọn nhân vật', () => {
  test('đủ 10 nhân vật, chỉ 3 nhân vật ban đầu chơi được', () => {
    const cards = characterCards('dungHop', STARTING_CHARACTERS)
    expect(cards).toHaveLength(10)
    expect(cards.filter((candidate) => candidate.unlocked).map((candidate) => candidate.id).sort()).toEqual([...STARTING_CHARACTERS].sort())
  })

  test('nhân vật khóa hiện điều kiện mở', () => {
    const cards = characterCards('dungHop', STARTING_CHARACTERS)
    expect(card(cards, 'toYen')).toMatchObject({ unlocked: false, unlock: 'Qua màn 5' })
    expect(card(cards, 'truongCo')).toMatchObject({ unlocked: true, unlock: 'Mở sẵn từ đầu' })
  })

  test('danh sách đã mở đưa vào quyết định ai chơi được', () => {
    const cards = characterCards('dungHop', [...STARTING_CHARACTERS, 'toYen'])
    expect(card(cards, 'toYen')).toMatchObject({ unlocked: true, unlock: 'Qua màn 5' })
  })

  test('hiện nội công, chỉ số và chiêu khởi đầu', () => {
    const truongCo = card(characterCards('dungHop', STARTING_CHARACTERS), 'truongCo')
    expect(truongCo.sect).toBe('Huyền Lôi Quán · Thổ')
    expect(truongCo.neigong).toBe('Chiêu nảy trúng thêm 3 mục tiêu')
    expect(truongCo.stats).toEqual(['Máu 95', 'Giáp 1', 'Tốc chạy 165', 'Tầm đánh 110', 'Tốc đánh 100'])
    expect(truongCo.starter).toBe('Thiên Tế Tấn Lôi')
  })

  test('Loạn Võ không dùng nội công', () => {
    expect(card(characterCards('loanVo', STARTING_CHARACTERS), 'truongCo').neigong).toBe('Loạn Võ không dùng nội công')
  })
})

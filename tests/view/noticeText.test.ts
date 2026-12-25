import { describe, expect, test } from 'vitest'
import { noticeText } from '../../src/view/noticeText'

describe('thông báo mở nhân vật', () => {
  test.each([
    ['truongCo', 'Đã mở nhân vật mới: Trương Cổ'],
    ['toYen', 'Đã mở nhân vật mới: Tô Yến (chơi được ở chặng sau)'],
  ])('%s', (characterId, text) => {
    expect(noticeText({ type: 'unlocked', characterId })).toBe(text)
  })
})

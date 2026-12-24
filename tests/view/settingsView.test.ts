import { describe, expect, test } from 'vitest'
import { createProgress, type Settings } from '../../src/rules/milestones'
import { settingRows } from '../../src/view/settingsView'

const defaults = createProgress().settings
const press = (settings: Settings, id: string) =>
  settingRows(settings)
    .flatMap((row) => row.controls)
    .find((control) => control.id === id)!.next

describe('trang tùy chọn', () => {
  test('hiện đủ 4 tùy chọn và giá trị', () => {
    expect(settingRows(defaults).map((row) => [row.label, row.value])).toEqual([
      ['Giảm chớp sáng', 'Tắt'],
      ['Rung màn hình', 'Bật'],
      ['Âm lượng nhạc', '60%'],
      ['Âm lượng tiếng động', '80%'],
    ])
  })

  test('bật tắt chỉ đổi đúng tùy chọn đó', () => {
    expect(press(defaults, 'reduceFlash')).toEqual({ ...defaults, reduceFlash: true })
    expect(press(defaults, 'screenShake')).toEqual({ ...defaults, screenShake: false })
  })

  test('âm lượng đổi từng 10% và dừng ở 0% và 100%', () => {
    expect(press(defaults, 'music-up')).toEqual({ ...defaults, music: 0.7 })
    expect(press(defaults, 'sfx-down')).toEqual({ ...defaults, sfx: 0.7 })
    expect(press({ ...defaults, music: 0.05 }, 'music-down')).toEqual({ ...defaults, music: 0 })
    expect(press({ ...defaults, music: 0 }, 'music-down')).toBeNull()
    expect(press({ ...defaults, sfx: 1 }, 'sfx-up')).toBeNull()
  })
})

import { describe, expect, test } from 'vitest'
import { CHARACTER_ART } from '../../src/art/characters'
import { ENEMY_ART } from '../../src/art/enemies'
import { ANIM_KEYS, ANIM_LENGTHS, type PixelSprite } from '../../src/art/pixels'
import { SCENERY_ART } from '../../src/art/scenery'
import { ARENA } from '../../src/sim/arena'

const sprites: [string, PixelSprite][] = [
  ...Object.entries(CHARACTER_ART).map(([id, sprite]): [string, PixelSprite] => [id, sprite!]),
  ...Object.entries(ENEMY_ART).map(([id, art]): [string, PixelSprite] => [id, art!.sprite]),
]

function expectWellFormed(rows: string[], width: number, height: number, palette: Record<string, string>) {
  expect(rows).toHaveLength(height)
  for (const row of rows) {
    expect(row).toHaveLength(width)
    for (const pixel of row) expect(palette).toHaveProperty([pixel])
  }
}

const count = (rows: string[], pixels: string) => [...rows.join('')].filter((pixel) => pixels.includes(pixel)).length

describe.each(sprites)('hình %s', (_id, sprite) => {
  test('đủ 12 hoạt cảnh, đúng số khung', () => {
    expect(ANIM_KEYS).toHaveLength(12)
    expect(Object.keys(sprite.frames).sort()).toEqual([...ANIM_KEYS].sort())
    for (const key of ANIM_KEYS) expect(sprite.frames[key]).toHaveLength(ANIM_LENGTHS[key.split('-')[0] as 'idle'])
  })

  test('mọi khung đúng kích thước và chỉ dùng ký tự trong bảng màu', () => {
    for (const key of ANIM_KEYS) {
      for (const frame of sprite.frames[key]) expectWellFormed(frame, sprite.width, sprite.height, sprite.palette)
    }
  })

  test('khung chạy khác nhau', () => {
    const frames = sprite.frames['run-left'].map((frame) => frame.join('\n'))
    expect(new Set(frames).size).toBe(frames.length)
  })
})

describe('Trương Cổ', () => {
  const sprite = CHARACTER_ART.truongCo!

  test('cỡ 32x40, bốn hướng khác nhau', () => {
    expect([sprite.width, sprite.height]).toEqual([32, 40])
    const facing = (['down', 'up', 'left', 'right'] as const).map((side) => sprite.frames[`idle-${side}`][0].join('\n'))
    expect(new Set(facing).size).toBe(4)
  })

  test('trống đồng lộ rõ khi nhìn từ sau lưng', () => {
    const bronze = (side: 'up' | 'down') => count(sprite.frames[`idle-${side}`][0], 'bBg')
    expect(bronze('up')).toBeGreaterThan(bronze('down') * 2)
  })
})

describe('chum tinh', () => {
  const art = ENEMY_ART.chumTinh!

  test('mọi hướng đều thấy mắt mang màu hành', () => {
    for (const key of ANIM_KEYS) {
      for (const frame of art.sprite.frames[key]) expect(count(frame, art.eyes.bright)).toBeGreaterThan(0)
    }
  })

  test('mảnh vỡ đúng dạng', () => {
    expect(art.shards.length).toBeGreaterThan(2)
    for (const shard of art.shards) expectWellFormed(shard, shard[0].length, shard.length, art.sprite.palette)
  })
})

function luminance(color: string): number {
  const value = Number.parseInt(color.slice(1), 16)
  return 0.299 * (value >> 16) + 0.587 * ((value >> 8) & 255) + 0.114 * (value & 255)
}

test('nền Trúc Lâm tối hơn hẳn nhân vật và quái', () => {
  const { data } = SCENERY_ART.trucLam!.paint(ARENA.w, ARENA.h)
  let ground = 0
  for (let index = 0; index < data.length; index += 4) {
    ground += 0.299 * data[index] + 0.587 * data[index + 1] + 0.114 * data[index + 2]
  }
  ground /= data.length / 4
  for (const [, sprite] of sprites) {
    const lit = [...sprite.frames['idle-down'][0].join('')].map((pixel) => sprite.palette[pixel]).filter((color) => color.startsWith('#'))
    const actor = lit.reduce((sum, color) => sum + luminance(color), 0) / lit.length
    expect(ground).toBeLessThan(actor * 0.7)
  }
})

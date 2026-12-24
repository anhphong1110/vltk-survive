import { describe, expect, test } from 'vitest'
import { CHARACTER_ART } from '../../src/art/characters'
import { ENEMY_ART } from '../../src/art/enemies'
import { ANIM_KEYS, ANIM_LENGTHS, CLEAR, INK, SIDES, type PixelSprite } from '../../src/art/pixels'
import { SCENERY_ART } from '../../src/art/scenery'
import { CHARACTERS } from '../../src/data/characters'
import type { CharacterId } from '../../src/data/types'
import { ARENA } from '../../src/sim/arena'

const sprites: [string, PixelSprite][] = [
  ...Object.entries(CHARACTER_ART),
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

interface Prop {
  pixels: string
  hand?: 'left' | 'right'
}

const PROPS: Record<CharacterId, Prop> = {
  lucTranNhac: { pixels: 'mMnz', hand: 'left' },
  toYen: { pixels: 'gGp' },
  macThanhDang: { pixels: 'bBlL' },
  aLinh: { pixels: 'oOz', hand: 'right' },
  bachSuong: { pixels: 'mMn', hand: 'right' },
  haiTrieu: { pixels: 'pP', hand: 'right' },
  hongLac: { pixels: 'rRy' },
  doanLiet: { pixels: 'oO' },
  truongCo: { pixels: 'bBg' },
  saMan: { pixels: 'bgG', hand: 'left' },
}

const pairs = CHARACTERS.flatMap((first, index) => CHARACTERS.slice(index + 1).map((second) => [first.id, second.id] as const))

const silhouette = (rows: string[]) => [...rows.join('')].map((pixel) => pixel !== CLEAR)

function lowestRow(rows: string[]): number {
  return rows.findLastIndex((row) => [...row].some((pixel) => pixel !== CLEAR))
}

function centreX(rows: string[], pixels: string): number {
  const columns = rows.flatMap((row) => [...row].flatMap((pixel, x) => (pixels.includes(pixel) ? [x + 0.5] : [])))
  return columns.reduce((sum, x) => sum + x, 0) / columns.length
}

describe.each(CHARACTERS.map((character) => character.id))('nhân vật %s', (id) => {
  const sprite = CHARACTER_ART[id]
  const { pixels, hand } = PROPS[id]

  test('cỡ 32x40, bốn hướng khác nhau, chân chạm cùng một hàng', () => {
    expect([sprite.width, sprite.height]).toEqual([32, 40])
    const facing = SIDES.map((side) => sprite.frames[`idle-${side}`][0])
    expect(new Set(facing.map((rows) => rows.join('\n'))).size).toBe(4)
    for (const side of SIDES) {
      for (const frame of sprite.frames[`idle-${side}`]) expect(lowestRow(frame)).toBe(38)
    }
  })

  test('đạo cụ lộ rõ ở mọi khung', () => {
    for (const key of ANIM_KEYS) {
      for (const frame of sprite.frames[key]) expect(count(frame, pixels), key).toBeGreaterThanOrEqual(12)
    }
  })

  test.runIf(hand)('đạo cụ nằm đúng tay', () => {
    const facing = hand === 'left' ? 1 : -1
    expect((centreX(sprite.frames['idle-down'][0], pixels) - 16) * facing).toBeGreaterThan(0)
    expect((centreX(sprite.frames['idle-up'][0], pixels) - 16) * facing).toBeLessThan(0)
    const far = hand === 'left' ? 'right' : 'left'
    expect(count(sprite.frames[`idle-${hand!}`][0], pixels)).toBeGreaterThan(count(sprite.frames[`idle-${far}`][0], pixels))
  })
})

describe.each(pairs)('%s và %s', (first, second) => {
  test('phân biệt được bằng đường viền', () => {
    for (const side of SIDES) {
      const one = silhouette(CHARACTER_ART[first].frames[`idle-${side}`][0])
      const other = silhouette(CHARACTER_ART[second].frames[`idle-${side}`][0])
      expect(one.filter((solid, index) => solid !== other[index]).length, side).toBeGreaterThanOrEqual(90)
    }
  })

  test('không dùng chung bảng màu', () => {
    const colors = (id: CharacterId) => new Set(Object.values(CHARACTER_ART[id].palette))
    const one = colors(first)
    const shared = [...colors(second)].filter((color) => one.has(color))
    expect(shared.length).toBeLessThan(one.size / 2)
  })
})

describe('Trương Cổ', () => {
  const sprite = CHARACTER_ART.truongCo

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

test('lưỡi kiếm Bạch Sương có viền tối, kể cả khi vắt ngang áo', () => {
  const sprite = CHARACTER_ART.bachSuong
  for (const key of ANIM_KEYS) {
    for (const rows of sprite.frames[key]) {
      const blade = rows.flatMap((row, y) => [...row].flatMap((pixel, x) => ('mMn'.includes(pixel) ? [{ x, y }] : [])))
      const edged = blade.filter(({ x, y }) => [rows[y - 1]?.[x], rows[y + 1]?.[x], rows[y][x - 1], rows[y][x + 1]].includes(INK))
      expect(edged.length / blade.length, key).toBeGreaterThanOrEqual(0.8)
    }
  }
})

test('không hình nhân vật nào bị cắt ở mép khung', () => {
  for (const [id, sprite] of Object.entries(CHARACTER_ART)) {
    for (const key of ANIM_KEYS) {
      for (const rows of sprite.frames[key]) {
        const edge = [rows[0], rows.at(-1), ...rows.map((row) => row[0] + row.at(-1))].join('')
        expect(edge, `${id} ${key}`).toMatch(/^[.K]*$/)
      }
    }
  }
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

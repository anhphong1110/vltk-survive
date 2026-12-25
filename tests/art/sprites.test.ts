import { describe, expect, test } from 'vitest'
import { ENEMY_ART } from '../../src/art/enemies'
import { HERO_FIGURES } from '../../src/art/figures'
import { luminanceOf, recordPen, visibleSamples } from './penRecorder'
import { ELEMENT_EYES } from '../../src/art/palette'
import { ANIM_KEYS, ANIM_LENGTHS, CLEAR, INK, type PixelSprite } from '../../src/art/pixels'
import { SCENERY_ART } from '../../src/art/scenery'
import type { Raster } from '../../src/art/scenery/raster'
import type { SceneId } from '../../src/data/waves'
import { BOSS_STATS, isBoss } from '../../src/data/bosses'
import { ENEMIES } from '../../src/data/enemies'
import { ELEMENTS } from '../../src/data/types'
import { ARENA } from '../../src/sim/arena'
import type { ActorKind } from '../../src/sim/enemies'

const sprites: [string, PixelSprite][] = Object.entries(ENEMY_ART).map(([id, art]) => [id, art.sprite])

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

describe('chum tinh', () => {
  const art = ENEMY_ART.thoPhi

  test('mọi khung đều thấy mắt mang màu hành', () => {
    for (const key of ANIM_KEYS) {
      for (const frame of art.sprite.frames[key]) expect(count(frame, art.eyes.bright)).toBeGreaterThan(0)
    }
  })
})

const KINDS = [...Object.keys(ENEMIES), ...Object.keys(BOSS_STATS)] as ActorKind[]
const USED = ['run-down', 'run-left', 'run-right'] as const

const ENEMY_PROPS: Record<ActorKind, string> = {
  thoPhi: 'pq',
  soi: 'rb',
  cungThu: 'rg',
  suTuDa: 'r',
  chuongNut: 'c',
  moGo: 'rw',
  traiChu: 'pqg',
  hoaDangNuong: 'gh',
  songSu: 'g',
  voDienTongSu: 'g',
}

const radiusOf = (kind: ActorKind) => (isBoss(kind) ? BOSS_STATS[kind].radius : ENEMIES[kind].radius)
const framesOf = (kind: ActorKind) => ANIM_KEYS.flatMap((key) => ENEMY_ART[kind].sprite.frames[key])
const usedFramesOf = (kind: ActorKind) => USED.flatMap((key) => ENEMY_ART[kind].sprite.frames[key])

function boundary(rows: string[], inside: string): [string, string][] {
  return rows.flatMap((row, y) =>
    [...row].flatMap((pixel, x) =>
      inside.includes(pixel)
        ? [rows[y - 1]?.[x], rows[y + 1]?.[x], row[x - 1], row[x + 1]]
            .filter((near): near is string => near !== undefined && near !== CLEAR && !inside.includes(near))
            .map((near): [string, string] => [pixel, near])
        : [],
    ),
  )
}

const solidColumns = (row: string) => [...row].flatMap((pixel, x) => (pixel === CLEAR || pixel === INK ? [] : [x]))

const extent = (columns: number[]) => (columns.length ? Math.max(...columns) - Math.min(...columns) + 1 : 0)

function normalised(rows: string[], size = 24): boolean[] {
  const filled = rows.flatMap((row, y) => [...row].flatMap((pixel, x) => (pixel === CLEAR ? [] : [{ x, y }])))
  const left = Math.min(...filled.map(({ x }) => x))
  const top = Math.min(...filled.map(({ y }) => y))
  const width = Math.max(...filled.map(({ x }) => x)) - left + 1
  const height = Math.max(...filled.map(({ y }) => y)) - top + 1
  const scale = Math.max(width, height) / size
  return Array.from({ length: size * size }, (_, index) => {
    const x = Math.floor(left + width / 2 + ((index % size) + 0.5 - size / 2) * scale)
    const y = Math.floor(top + height / 2 + (Math.floor(index / size) + 0.5 - size / 2) * scale)
    return (rows[y]?.[x] ?? CLEAR) !== CLEAR
  })
}

test('mỗi loại quái và boss đều có hình', () => {
  expect(Object.keys(ENEMY_ART).sort()).toEqual([...KINDS].sort())
})

describe.each(KINDS)('quái %s', (kind) => {
  const art = ENEMY_ART[kind]
  const radius = radiusOf(kind)

  test('mọi hướng đang dùng đều thấy mắt mang màu hành', () => {
    for (const frame of usedFramesOf(kind)) expect(count(frame, art.eyes.bright)).toBeGreaterThanOrEqual(2)
  })

  test('mắt nổi trên nền xung quanh với cả năm hành', () => {
    const { bright, dim } = art.eyes
    for (const element of ELEMENTS) {
      const eye = luminance(ELEMENT_EYES[element].bright)
      const pairs = usedFramesOf(kind).flatMap((frame) => boundary(frame, bright + dim).filter(([pixel]) => pixel === bright))
      const clear = pairs.filter(([, near]) => eye - luminance(art.sprite.palette[near]) >= 40)
      expect(clear.length / pairs.length, element).toBeGreaterThanOrEqual(0.8)
    }
  })

  test('đạo cụ lộ rõ ở mọi hướng đang dùng', () => {
    const { palette } = art.sprite
    for (const frame of usedFramesOf(kind)) {
      expect(count(frame, ENEMY_PROPS[kind])).toBeGreaterThanOrEqual(8)
      const pairs = boundary(frame, ENEMY_PROPS[kind])
      const clear = pairs.filter(([pixel, near]) => Math.abs(luminance(palette[pixel]) - luminance(palette[near])) >= 40)
      expect(clear.length / pairs.length).toBeGreaterThanOrEqual(0.7)
    }
  })

  test('thân hình khớp vòng va chạm', () => {
    const centreRow = art.originY * art.sprite.height
    const centreColumn = art.sprite.width / 2
    for (const frame of usedFramesOf(kind)) {
      const band = frame.slice(Math.floor(centreRow - radius / 2), Math.ceil(centreRow + radius / 2))
      expect(Math.max(...band.map((row) => extent(solidColumns(row))))).toBeGreaterThanOrEqual(radius * 1.6)
      expect(Math.max(...frame.map((row) => extent(solidColumns(row))))).toBeLessThanOrEqual(radius * 2.9)
      let inside = 0
      let covered = 0
      frame.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) {
          if (Math.hypot(x + 0.5 - centreColumn, y + 0.5 - centreRow) > radius) continue
          inside++
          if (row[x] !== CLEAR) covered++
        }
      })
      expect(covered / inside).toBeGreaterThanOrEqual(0.7)
    }
  })

  test.runIf(kind !== 'thoPhi')('không bị cắt ở mép khung', () => {
    for (const rows of framesOf(kind)) {
      expect([rows[0], rows.at(-1), ...rows.map((row) => row[0] + row.at(-1))].join('')).toMatch(/^[.K]*$/)
    }
  })

  test('biểu tượng trạng thái nằm trên đỉnh hình', () => {
    const top = Math.min(...framesOf(kind).map((rows) => rows.findIndex((row) => row !== CLEAR.repeat(art.sprite.width))))
    expect(art.originY * art.sprite.height - radius - art.statusOffset).toBeLessThanOrEqual(top)
  })

  test('mảnh vỡ đúng dạng', () => {
    expect(art.shards.length).toBeGreaterThan(2)
    for (const shard of art.shards) expectWellFormed(shard, shard[0].length, shard.length, art.sprite.palette)
  })
})

const kindPairs = KINDS.flatMap((first, index) => KINDS.slice(index + 1).map((second) => [first, second] as const))

test.each(kindPairs)('%s và %s phân biệt được bằng đường viền dù cùng cỡ', (first, second) => {
  const one = normalised(ENEMY_ART[first].sprite.frames['run-down'][0])
  const other = normalised(ENEMY_ART[second].sprite.frames['run-down'][0])
  const differing = one.filter((solid, index) => solid !== other[index]).length
  const union = one.filter((solid, index) => solid || other[index]).length
  expect(differing / union).toBeGreaterThanOrEqual(0.15)
})

test.each([
  ['traiChu', 'thoPhi'],
  ['hoaDangNuong', 'cungThu'],
  ['songSu', 'suTuDa'],
] as const)('%s to và cầu kỳ hơn %s', (boss, small) => {
  const shown = (kind: ActorKind) => ENEMY_ART[kind].sprite.frames['run-down'][0]
  const solid = (kind: ActorKind) => [...shown(kind).join('')].filter((pixel) => pixel !== CLEAR).length
  const colours = (kind: ActorKind) => new Set(shown(kind).join('')).size
  expect(solid(boss)).toBeGreaterThan(solid(small) * 2.5)
  expect(colours(boss)).toBeGreaterThanOrEqual(colours(small))
})

test('Vô Diện Tông Sư không có mắt, quầng sáng nằm giữa mặt nạ', () => {
  const { sprite, eyes } = ENEMY_ART.voDienTongSu
  for (const frame of usedFramesOf('voDienTongSu')) {
    const glow = frame.flatMap((row) => solidColumns(row).filter((x) => row[x] === eyes.bright))
    const centre = (Math.min(...glow) + Math.max(...glow) + 1) / 2
    expect(Math.abs(centre - sprite.width / 2)).toBeLessThanOrEqual(5)
    expect(extent(glow)).toBeLessThanOrEqual(8)
  }
})

function luminance(color: string): number {
  const value = Number.parseInt(color.slice(1), 16)
  return 0.299 * (value >> 16) + 0.587 * ((value >> 8) & 255) + 0.114 * (value & 255)
}

const SCENES: SceneId[] = ['trucLam', 'coTran', 'tuyetSon']

const painted = new Map<SceneId, Raster>()

function paintedScene(id: SceneId): Raster {
  const raster = painted.get(id) ?? SCENERY_ART[id].paint(ARENA.w, ARENA.h)
  painted.set(id, raster)
  return raster
}

test('mỗi màn đều có cảnh', () => {
  expect(Object.keys(SCENERY_ART).sort()).toEqual([...SCENES].sort())
})

describe.each(SCENES)('cảnh %s', (id) => {
  test('phủ kín đấu trường', () => {
    const { width, height, data } = paintedScene(id)
    expect([width, height, data.length]).toEqual([ARENA.w, ARENA.h, ARENA.w * ARENA.h * 4])
    expect(data.every((value, index) => index % 4 !== 3 || value === 255)).toBe(true)
  })

  test('vẽ lại ra đúng hình cũ', () => {
    const again = SCENERY_ART[id].paint(ARENA.w, ARENA.h)
    const first = paintedScene(id).data
    expect(again.data.every((value, index) => value === first[index])).toBe(true)
  })

  test('nền tối hơn hẳn nhân vật và quái', () => {
    const { data } = paintedScene(id)
    let ground = 0
    for (let index = 0; index < data.length; index += 4) {
      ground += 0.299 * data[index] + 0.587 * data[index + 1] + 0.114 * data[index + 2]
    }
    ground /= data.length / 4
    for (const [actorId, sprite] of sprites) {
      const lit = [...sprite.frames['idle-down'][0].join('')].map((pixel) => sprite.palette[pixel]).filter((color) => color.startsWith('#'))
      const actor = lit.reduce((sum, color) => sum + luminance(color), 0) / lit.length
      expect(ground, actorId).toBeLessThan(actor * 0.7)
    }
    for (const [heroId, figure] of Object.entries(HERO_FIGURES)) {
      const marks = recordPen((pen) => figure.paint(pen, 'idle-front/0', { accent: '#d99a2b', tier: 0 }))
      const lit = visibleSamples(marks, figure.width, figure.height).flatMap((mark) => (mark ? [luminanceOf(mark.style)] : []))
      const actor = lit.reduce((sum, value) => sum + value, 0) / lit.length
      expect(ground, heroId).toBeLessThan(actor * 0.7)
    }
  })
})

test.each([
  ['trucLam', 'coTran'],
  ['trucLam', 'tuyetSon'],
  ['coTran', 'tuyetSon'],
] as const)('cảnh %s và %s khác hẳn nhau', (first, second) => {
  const one = paintedScene(first).data
  const other = paintedScene(second).data
  let differing = 0
  for (let index = 0; index < one.length; index += 4) {
    if (Math.abs(one[index] - other[index]) + Math.abs(one[index + 1] - other[index + 1]) + Math.abs(one[index + 2] - other[index + 2]) > 12) differing++
  }
  expect(differing / (one.length / 4)).toBeGreaterThan(0.5)
})

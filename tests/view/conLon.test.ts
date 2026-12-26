import type { Scene } from 'phaser'
import { describe, expect, test, vi } from 'vitest'
import frames from '../../public/assets/art/hero/frames.json'
import { BOOKS } from '../../src/art/effects/flipbook'
import type { EffectPainter, SpriteOptions } from '../../src/art/effects/painter'
import { useHeroFrames } from '../../src/art/figures/hero'
import { skillById } from '../../src/data/skills'
import { VARIANTS, VARIANT_TUNING, variantById, variantsOf, type VariantId } from '../../src/data/variants'
import type { SkillRank } from '../../src/rules/form'
import { placeField, type Field } from '../../src/sim/fields'
import type { SimEvent } from '../../src/sim/world'
import { drawConLonStates } from '../../src/view/conLonStates'
import { shakeFor } from '../../src/view/shake'
import { createSpellArt, MAX_SPELLS } from '../../src/view/spellArt'
import { heroFigure } from '../../src/view/sprites'
import { armedWorld, dummy } from '../sim/arena'

useHeroFrames(frames)

type Cast = Extract<SimEvent, { type: 'cast' }>

interface Shown extends SpriteOptions {
  key: string
  frame: number
  x: number
  y: number
  layer: string
}

const FIGURE = heroFigure('truongCo')
const HERO = { x: 0, y: 0 }
const TIP = { x: 12, y: -30 }
const SKILLS = ['lienLoi', 'tranPhu', 'loiTrong', 'thienKiep']
const sheets = import.meta.glob<string>('../../public/assets/art/con-lon/*.webp', { query: '?inline', import: 'default', eager: true })

function record(paint: (layers: Parameters<ReturnType<typeof createSpellArt>['draw']>[0]) => void): Shown[] {
  const shown: Shown[] = []
  const layer = (name: string): EffectPainter => ({
    draw: () => {},
    line: () => {},
    sprite: (key, frame, x, y, options) => shown.push({ key, frame: Number(frame), x, y, layer: name, ...options }),
  })
  paint({ ground: layer('ground'), air: layer('air'), groundGlow: layer('groundGlow'), airGlow: layer('airGlow') })
  return shown
}

const castOf = (skillId: string, variant?: VariantId, level: SkillRank = 4): Cast => ({
  type: 'cast', skillId, variant, level, x: 0, y: 0, radius: skillById(skillId).levels[level - 1].radius,
  points: skillId === 'loiTrong' ? [HERO] : [{ x: 80, y: 10, kind: 'thoPhi' }, { x: 40, y: 60, kind: 'thoPhi' }, { x: 80, y: 10, kind: 'thoPhi' }],
})

function playthrough(event: SimEvent, { reduceFlash = false, lean = false, steps = 130 } = {}): Shown[][] {
  const spells = createSpellArt(FIGURE)
  spells.add(event, HERO, TIP)
  return Array.from({ length: steps }, () => {
    const shown = record((layers) => spells.draw(layers, HERO, reduceFlash, lean))
    spells.tick()
    return shown
  })
}

function pixelSize(url: string): { width: number; height: number } {
  const bytes = Uint8Array.from(atob(url.split(',')[1].slice(0, 64)), (letter) => letter.charCodeAt(0))
  const at = (offset: number, count: number) => Array.from({ length: count }, (_, byte) => bytes[offset + byte] * 256 ** byte).reduce((a, b) => a + b, 0)
  expect(String.fromCharCode(...bytes.slice(12, 16))).toBe('VP8X')
  return { width: at(24, 3) + 1, height: at(27, 3) + 1 }
}

describe('tên theo Côn Lôn trong Võ Lâm Truyền Kỳ', () => {
  test('bốn chiêu mang tên gốc', () => {
    expect(SKILLS.map((id) => skillById(id).name)).toEqual([
      'Thiên Tế Tấn Lôi', 'Thiên Lôi Chấn Nhạc', 'Cuồng Phong Sậu Điện', 'Lôi Động Cửu Thiên',
    ])
  })

  test('các hướng có bản gốc mang tên gốc, không tên nào trùng', () => {
    const named: Partial<Record<VariantId, string>> = {
      lienHoan: 'Cuồng Lôi Chấn Địa', loiAn: 'Túy Tiên Tá Cốt', noPhu: 'Khí Tâm Phù', phongAn: 'Ki Bán Phù', buaBay: 'Thúc Phược Chú',
      dayRa: 'Hô Phong Pháp', hutVao: 'Cửu Thiên Cương Phong', hoThe: 'Thiên Thanh Địa Trọc', muaSet: 'Ngũ Lôi Chánh Pháp',
    }
    for (const [id, name] of Object.entries(named)) expect(variantById(id as VariantId).name).toBe(name)
    const names = [...SKILLS.map((id) => skillById(id).name), ...VARIANTS.map(({ name }) => name)]
    expect(new Set(names).size).toBe(names.length)
  })
})

test('mọi khung hình nằm trong tấm', () => {
  for (const book of Object.values(BOOKS)) {
    const { width, height } = pixelSize(sheets[`../../public/assets/art/${book.key}`])
    expect([width % book.width, height % book.height], book.key).toEqual([0, 0])
    expect(book.first + book.frames, book.key).toBeLessThanOrEqual((width / book.width) * (height / book.height))
  }
})

describe.each(SKILLS)('%s', (skillId) => {
  const variants = [undefined, ...variantsOf(skillId).map(({ id }) => id)]

  test('có hào quang tụ khí, hình chạy nhiều khung rồi tắt hẳn', () => {
    const shown = playthrough(castOf(skillId))
    expect(shown[1].map(({ key }) => key)).toContain(BOOKS.cast.key)
    const perSheet = new Map<string, Set<number>>()
    for (const { key, frame } of shown.flat()) perSheet.set(key, (perSheet.get(key) ?? new Set()).add(frame))
    for (const [key, used] of perSheet) expect(used.size, key).toBeGreaterThan(2)
    expect(shown.at(-1)).toEqual([])
  })

  test('mỗi hướng cho một bộ hình riêng', () => {
    const looks = variants.map((variant) => {
      const world = armedWorld({ character: 'truongCo' })
      const kind = ({ phongAn: 'seal', buaBay: 'trap', truyKich: 'bolt', loiTran: 'storm' } as Partial<Record<VariantId, Field['kind']>>)[variant!]
      if (kind) placeField(world, { kind, skill: { skillId, level: 4, variant }, x: 0, y: 0, radius: 80, age: 1, remaining: 1 })
      if (variant === 'hoThe') world.hero.braceTime = 1
      if (variant === 'loiAn') dummy(world, 50, 0).markTime = 2
      const states = record((layers) => drawConLonStates(layers, world, FIGURE, false, false))
      const drawn = [...playthrough(castOf(skillId, variant)).flat(), ...states]
      return [...new Set(drawn.map(({ key, tint }) => `${key}:${tint ?? ''}`))].sort().join()
    })
    expect(new Set(looks).size).toBe(variants.length)
  })

  test('giảm chớp sáng thì mờ hẳn và bỏ lớp cộng sáng', () => {
    const [full, calm] = [false, true].map((reduceFlash) => playthrough(castOf(skillId), { reduceFlash }).flat())
    const brightest = (list: Shown[]) => Math.max(...list.map(({ alpha }) => alpha!))
    expect(brightest(calm)).toBeLessThanOrEqual(brightest(full) * 0.35 + 1e-9)
    expect(full.some(({ layer }) => layer.endsWith('Glow'))).toBe(true)
    expect(calm.some(({ layer }) => layer.endsWith('Glow'))).toBe(false)
  })
})

test('sét nảy nối từ đầu trượng tới từng mục tiêu', () => {
  const event = castOf('lienLoi')
  const bolts = playthrough(event).flat().filter(({ key, layer }) => key === BOOKS.bolt.key && layer === 'air')
  const starts = bolts.map(({ x, y, angle, width }) => {
    const half = (width! * 492) / 512 / 2
    return [Math.round(x - Math.cos(angle!) * half), Math.round(y - Math.sin(angle!) * half)]
  })
  expect(starts[0]).toEqual([TIP.x, TIP.y])
  expect(new Set(starts.map(String)).size).toBe(event.points.length)
})

test('Cửu Thiên Cương Phong cuốn vào trong, Hô Phong Pháp thổi lốc ra ngoài', () => {
  const gustFrames = (variant: VariantId) =>
    playthrough(castOf('loiTrong', variant)).flat().filter(({ key, layer }) => key === BOOKS.gust.key && layer === 'groundGlow').map(({ frame }) => frame)
  const pulled = gustFrames('hutVao')
  const pushed = gustFrames('dayRa')
  expect(pulled[0]).toBeGreaterThan(pulled.at(-1)!)
  expect(pushed[0]).toBeLessThan(pushed.at(-1)!)
  const shown = playthrough(castOf('loiTrong', 'dayRa'))
  const reach = (step: number) => Math.max(...shown[step].filter(({ key }) => key === BOOKS.gale.key).map(({ x, y }) => Math.hypot(x, y)))
  expect(reach(35)).toBeGreaterThan(reach(2) + 60)
})

test('số hình phép có giới hạn, hình phụ bị bỏ trước', () => {
  const spells = createSpellArt(FIGURE)
  for (let index = 0; index < 60; index++) spells.add(castOf('thienKiep', undefined, 10), HERO, TIP)
  for (let step = 0; step < 6; step++) spells.tick()
  const shown = record((layers) => spells.draw(layers, HERO, false, false))
  expect(shown.length).toBeGreaterThan(0)
  expect(shown.length).toBeLessThanOrEqual(MAX_SPELLS * 3)
  const lean = record((layers) => spells.draw(layers, HERO, false, true))
  expect(lean.length).toBeLessThanOrEqual(shown.length)
})

test('Thúc Phược Chú nổ thì gọi thiên lôi', () => {
  const radius = skillById('tranPhu').levels[3].radius * VARIANT_TUNING.buaBay.radiusScale
  const blast: SimEvent = { type: 'explosion', x: 0, y: 0, radius, skillId: 'tranPhu', level: 4, hostile: false }
  expect(playthrough(blast).flat().map(({ key }) => key)).toContain(BOOKS.judgement.key)
  expect(playthrough({ ...blast, hostile: true }).flat()).toEqual([])
})

describe('rung màn hình', () => {
  const strengthOf = (event: SimEvent) => {
    const shake = vi.fn()
    shakeFor({ cameras: { main: { zoom: 1, shake } } } as unknown as Scene, event)
    return (shake.mock.calls[0]?.[1] as number | undefined) ?? 0
  }

  test.each(SKILLS)('%s rung mạnh dần theo hình', (skillId) => {
    const strengths = ([1, 4, 7, 10] as SkillRank[]).map((level) => strengthOf(castOf(skillId, undefined, level)))
    for (const form of [1, 2, 3]) expect(strengths[form]).toBeGreaterThan(strengths[form - 1])
    expect(strengths[3]).toBeLessThan(strengthOf({ type: 'heroHit', x: 0, y: 0, amount: 1 }))
  })

  test('đặt bùa hay dựng trận thì chưa rung', () => {
    expect(strengthOf({ ...castOf('tranPhu', 'buaBay'), points: [] })).toBe(0)
    expect(strengthOf({ ...castOf('thienKiep', 'loiTran'), points: [] })).toBe(0)
  })
})

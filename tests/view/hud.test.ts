import type { Scene } from 'phaser'
import { describe, expect, test, vi } from 'vitest'
import { iconKey } from '../../src/art/icons'
import { BOSS_STATS } from '../../src/data/bosses'
import { BUFF_COOLDOWN, BUFF_DURATION } from '../../src/data/buffs'
import { activate, readySlot } from '../../src/rules/buffs'
import { countdown, STEP, viewRect } from '../../src/sim/arena'
import { createBattle, startRun } from '../../src/sim/run'
import type { World } from '../../src/sim/world'
import { COLORS } from '../../src/view/colors'
import { createHud } from '../../src/view/hud'
import { buffSlotView } from '../../src/view/hud/buffSlots'
import { THEME } from '../../src/view/theme'
import { blend, contrast, rgb } from './contrast'
import { layoutScene } from './layoutScene'

vi.mock('phaser', () => ({ Scene: class {}, BlendModes: {} }))

const learned = { root: 3, sharedBuff: 2, skillA: 4, buffA: 1 }

function battle(wave = 1): World {
  return createBattle({ ...startRun('truongCo', 'chinhTong', 1), wave, learned, bindings: ['tuLoi', 'trongTran'] })
}

function hudOn(world: World) {
  const layout = layoutScene()
  const hud = createHud(layout.parts as unknown as Scene, 0, { gold: 0, exp: 0 })
  hud.draw(world, null)
  const texts = () => layout.shapes.filter((shape) => shape.kind === 'text' && shape.visible).map((shape) => shape.content)
  const shapeOf = (content: string) => layout.shapes.find((shape) => shape.content === content && shape.visible)!
  return { layout, hud, texts, shapeOf }
}

function elapse(world: World, seconds: number): void {
  for (let step = 0; step < Math.round(seconds / STEP); step++) {
    for (const slot of world.buffs) {
      if (!slot) continue
      slot.remaining = countdown(slot.remaining)
      slot.cooldown = countdown(slot.cooldown)
    }
  }
}

describe('ô buff', () => {
  test('trống và sẵn sàng', () => {
    expect(buffSlotView(null)).toEqual({ state: 'empty', ratio: 0, seconds: 0 })
    expect(buffSlotView(readySlot({ id: 'tuLoi', level: 1 }))).toEqual({ state: 'ready', ratio: 0, seconds: 0 })
  })

  test('đang bật đếm từ 6, đang hồi đếm đến khi bấm được', () => {
    const slot = readySlot({ id: 'tuLoi', level: 1 })
    activate(slot)
    expect(buffSlotView(slot)).toEqual({ state: 'active', ratio: 1, seconds: BUFF_DURATION })
    slot.remaining = 0
    slot.cooldown = BUFF_COOLDOWN - BUFF_DURATION
    expect(buffSlotView(slot)).toEqual({ state: 'cooling', ratio: 0.6, seconds: 9 })
    slot.cooldown = 0.01
    expect(buffSlotView(slot)).toMatchObject({ state: 'cooling', seconds: 1 })
    slot.cooldown = 0
    expect(buffSlotView(slot).state).toBe('ready')
  })
})

describe('màn hình trong trận', () => {
  test('hiện chiêu kèm cấp, hai ô buff với phím Q và E, trạng thái bằng chữ', () => {
    const world = battle()
    const { hud, texts } = hudOn(world)
    expect(texts()).toEqual(expect.arrayContaining(['Cấp 3', 'Cấp 4', 'Q', 'E', 'Sẵn sàng']))
    activate(world.buffs[0]!)
    hud.draw(world, null)
    expect(texts()).toContain(`Bật ${BUFF_DURATION} giây`)
    elapse(world, BUFF_DURATION)
    hud.draw(world, null)
    expect(texts()).toContain(`Hồi ${BUFF_COOLDOWN - BUFF_DURATION} giây`)
  })

  test('hình chuột sáng đúng nút và biểu tượng buff đang gắn', () => {
    const { layout } = hudOn(battle())
    const keys = layout.shapes.filter((shape) => shape.visible).map((shape) => shape.texture)
    for (const id of ['mouseLeft', 'mouseRight', 'tuLoi', 'trongTran', 'lienLoi', 'loiTrong']) expect(keys).toContain(iconKey(id))
  })

  test('không tạo thêm chữ hay ảnh qua các khung hình', () => {
    const world = battle()
    const { layout, hud } = hudOn(world)
    const count = layout.shapes.length
    activate(world.buffs[0]!)
    world.cooldowns = world.cooldowns.map(() => 0.5)
    for (let frame = 0; frame < 5; frame++) hud.draw(world, null)
    elapse(world, BUFF_COOLDOWN)
    hud.draw(world, null)
    expect(layout.shapes.length).toBe(count)
  })

  test('nhân vật, cảnh báo hay mũi tên nằm dưới: chữ, máu và thanh máu trùm vẫn đạt 4,5:1', () => {
    for (const wave of [1, 5]) {
      const world = battle(wave)
      if (wave === 5) world.enemies = [bossAt(world, 0, -900)]
      const { hud, layout } = hudOn(world)
      activate(world.buffs[0]!)
      for (const [x, y] of [[100, 20], [320, 20], [560, 20], [320, 335]]) {
        world.telegraphs = [warningAt(world, x, y)]
        hud.draw(world, null)
        expect(faintTexts(layout)).toEqual([])
        expect(barContrast(layout, COLORS.health)).toBeGreaterThanOrEqual(4.5)
        if (wave === 5) expect(barContrast(layout, COLORS.danger)).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  test('nền ô mờ đi để thấy cảnh báo bên dưới, biểu tượng giữ nguyên', () => {
    const world = battle()
    const { hud, layout, shapeOf } = hudOn(world)
    expect(panelAlpha(layout)).toBeGreaterThan(0.8)
    world.telegraphs = [warningAt(world, 320, 335)]
    hud.draw(world, null)
    expect(panelAlpha(layout)).toBeLessThanOrEqual(0.3)
    expect(shapeOf('Q').alpha).toBe(1)
    const icons = layout.shapes.filter((shape) => shape.visible && shape.texture.startsWith('icon:'))
    expect(icons.map((icon) => icon.alpha)).toEqual(icons.map(() => 1))
  })

  test('thanh máu trùm có khung đục suốt chiều dài dù nền đã mờ', () => {
    const world = battle(5)
    world.enemies = [{ ...bossAt(world, 0, -900), hp: BOSS_STATS.traiChu.hp * 0.4 }]
    const { hud, layout } = hudOn(world)
    world.telegraphs = [warningAt(world, 320, 34)]
    hud.draw(world, null)
    const squares = layout.shapes.filter((shape) => shape.visible && shape.texture === 'square')
    const fill = squares.find((shape) => shape.tint === COLORS.danger && shape.h === 7 && shape.y === 33.5)!
    const left = fill.x - fill.w / 2
    const right = left + 240
    const opaque = squares.filter((shape) => shape.alpha === 1)
    const edges = opaque.filter((shape) => shape.h <= 1 && shape.w >= 240 && Math.abs(shape.y - fill.y) < 8)
    const ends = opaque.filter((shape) => shape.w <= 1 && Math.abs(shape.y - fill.y) < 1)

    expect(fill.w).toBeCloseTo(96)
    expect(edges.map((shape) => Math.sign(shape.y - fill.y)).sort()).toEqual([-1, 1])
    for (const edge of edges) expect(edge.x).toBeCloseTo(left + 120)
    expect(ends.some((shape) => shape.x < left)).toBe(true)
    expect(ends.some((shape) => shape.x > right)).toBe(true)
  })

  test('đường cảnh báo chéo chỉ làm mờ vùng nó thật sự đi qua', () => {
    const world = battle()
    const { hud, layout } = hudOn(world)
    const view = viewRect(world.hero)
    const line = (x: number, y: number, toX: number, toY: number) => ({
      shape: 'line' as const,
      x: view.x + x,
      y: view.y + y,
      size: Math.hypot(toX - x, toY - y),
      angle: Math.atan2(toY - y, toX - x),
      remaining: 1,
      total: 1,
    })
    world.telegraphs = [line(200, 100, 600, 360)]
    hud.draw(world, null)
    expect(panelAlpha(layout)).toBeGreaterThan(0.8)
    world.telegraphs = [line(200, 200, 320, 350)]
    hud.draw(world, null)
    expect(panelAlpha(layout)).toBeLessThanOrEqual(0.3)
  })

  test('không nhấp nháy ở mép vùng: phải ra xa hơn mới rõ lại', () => {
    const world = battle()
    const { hud, layout } = hudOn(world)
    const circleAbove = (gap: number) => {
      world.telegraphs = [warningAt(world, 320, 314 - 30 - gap)]
      hud.draw(world, null)
      return panelAlpha(layout)
    }
    expect(circleAbove(4)).toBeGreaterThan(0.8)
    expect(circleAbove(-2)).toBeLessThanOrEqual(0.3)
    expect(circleAbove(4)).toBeLessThanOrEqual(0.3)
    expect(circleAbove(20)).toBeGreaterThan(0.8)
  })
})

type Layout = ReturnType<typeof layoutScene>

function warningAt(world: World, x: number, y: number) {
  const view = viewRect(world.hero)
  return { shape: 'circle' as const, x: view.x + x, y: view.y + y, size: 30, angle: 0, remaining: 1, total: 1 }
}

function bossAt(world: World, dx: number, dy: number): World['enemies'][number] {
  return { kind: 'traiChu', x: world.hero.x + dx, y: world.hero.y + dy, radius: 30, hp: 100, maxHp: 100 } as World['enemies'][number]
}

const BACKDROPS = [rgb(0xffffff), rgb(0x000000), rgb(COLORS.danger)]

function faintTexts(layout: Layout): string[] {
  return layout.shapes
    .filter((shape) => shape.kind === 'text' && shape.visible && shape.content !== '')
    .flatMap(({ content, color, alpha, style }) =>
      BACKDROPS.filter((under) => contrast(blend(rgb(color), under, alpha), blend(rgb(style!.stroke!), under, alpha)) < 4.5).map(
        () => `${content} ${alpha}`,
      ),
    )
}

function barContrast(layout: Layout, fill: number): number {
  const squares = layout.shapes.filter((shape) => shape.visible && shape.texture === 'square')
  const bar = squares.find((shape) => shape.tint === fill && shape.h <= 10)!
  const backings = squares.filter(
    (shape) => shape.tint === COLORS.black && shape.w > bar.w && shape.h > bar.h && Math.abs(shape.y - bar.y) < 1 && Math.abs(shape.x - bar.x) <= (shape.w - bar.w) / 2,
  )
  return Math.min(
    ...BACKDROPS.map((under) => {
      const backed = backings.reduce((color, backing) => blend(rgb(COLORS.black), color, backing.alpha), under)
      return contrast(blend(rgb(fill), backed, bar.alpha), backed)
    }),
  )
}

function panelAlpha(layout: Layout): number {
  const panels = layout.shapes.filter((shape) => shape.visible && shape.tint === THEME.panel && shape.y > 300)
  return Math.max(...panels.map((panel) => panel.alpha))
}

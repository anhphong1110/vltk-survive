import type { Scene } from 'phaser'
import { describe, expect, test, vi } from 'vitest'
import { iconKey } from '../../src/art/icons'
import { BUFF_COOLDOWN, BUFF_DURATION } from '../../src/data/buffs'
import { activate, readySlot } from '../../src/rules/buffs'
import { countdown, STEP } from '../../src/sim/arena'
import { createBattle, startRun } from '../../src/sim/run'
import type { World } from '../../src/sim/world'
import { createHud } from '../../src/view/hud'
import { buffSlotView } from '../../src/view/hud/buffSlots'
import { layoutScene } from './layoutScene'

vi.mock('phaser', () => ({ Scene: class {}, BlendModes: {} }))

const learned = { root: 3, sharedBuff: 2, skillA: 4, buffA: 1 }

function battle(): World {
  return createBattle({ ...startRun('truongCo', 'chinhTong', 1), learned, bindings: ['tuLoi', 'trongTran'] })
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

  test('mờ đi khi nhân vật đứng dưới, rõ lại khi rời đi', () => {
    const world = battle()
    const { hud, shapeOf } = hudOn(world)
    expect(shapeOf('Q').alpha).toBe(1)
    world.hero.y = 535
    hud.draw(world, null)
    expect(shapeOf('Q').alpha).toBeLessThan(0.5)
    expect(shapeOf('Khinh công').alpha).toBe(1)
    world.hero.x = 8
    world.hero.y = 12
    hud.draw(world, null)
    expect(shapeOf('Q').alpha).toBe(1)
    expect(shapeOf('Khinh công').alpha).toBeLessThan(0.5)
  })

  test('mờ đi khi vùng đỏ cảnh báo nằm dưới', () => {
    const world = battle()
    const { hud, shapeOf } = hudOn(world)
    world.telegraphs.push({ shape: 'circle', x: world.hero.x, y: world.hero.y + 150, size: 30, angle: 0, remaining: 1, total: 1 })
    hud.draw(world, null)
    expect(shapeOf('Q').alpha).toBeLessThan(0.5)
    world.telegraphs = [{ shape: 'line', x: world.hero.x, y: world.hero.y, size: 200, angle: Math.PI / 2, remaining: 1, total: 1 }]
    hud.draw(world, null)
    expect(shapeOf('Q').alpha).toBeLessThan(0.5)
    world.telegraphs = []
    hud.draw(world, null)
    expect(shapeOf('Q').alpha).toBe(1)
  })
})

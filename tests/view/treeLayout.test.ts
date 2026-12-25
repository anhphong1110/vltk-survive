import type { Scene } from 'phaser'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { iconKey } from '../../src/art/icons'
import { RELICS } from '../../src/data/relics'
import { SLOT_IDS } from '../../src/data/trees/types'
import { createProgress } from '../../src/rules/milestones'
import { startTraining } from '../../src/sim/run'
import { moveFocus, type Box, type Direction } from '../../src/view/focus'
import { SELECTED_REACH, type ButtonSpec } from '../../src/view/menu'
import { treeLayout } from '../../src/view/treeLayout'
import { inShop } from '../sim/runs'
import { layoutScene } from './layoutScene'

const shown = vi.hoisted(() => ({ buttons: [] as ButtonSpec[], focusId: undefined as string | undefined }))

vi.mock('phaser', () => ({ Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown' } } }))
vi.mock('../../src/audio/engine', () => ({ audio: { playTrack: () => {}, play: () => {} } }))
vi.mock('../../src/view/menu', async (original) => ({
  ...(await original<typeof import('../../src/view/menu')>()),
  createMenu: () => ({
    show: (buttons: ButtonSpec[], focusId?: string) => Object.assign(shown, { buttons, focusId }),
  }),
}))

const DIRECTIONS: Direction[] = ['left', 'right', 'up', 'down']

async function sceneButtons(name: 'Arts' | 'Shop' | 'Select', data: object): Promise<ButtonSpec[]> {
  const module = (await import(`../../src/scenes/${name}.ts`)) as Record<string, new () => object>
  const progress = { ...createProgress(), relics: RELICS.map((relic) => relic.id) }
  const scene = Object.assign(new module[name](), layoutScene({ progress }).parts) as unknown as {
    init(data: object): void
    create(): void
  }
  scene.init(data)
  scene.create()
  return shown.buttons
}

const artsButtons = (data: object) => sceneButtons('Arts', data)

const press = (id: string) => shown.buttons.find((button) => button.id === id)!.onPress()

const selectedSlots = () => shown.buttons.filter((button) => SLOT_IDS.includes(button.id as never) && button.selected).map((button) => button.id)

function gap(a: Box, b: Box): number {
  return Math.max(b.x - a.x - a.w, a.x - b.x - b.w, b.y - a.y - a.h, a.y - b.y - b.h)
}

function crowded(buttons: ButtonSpec[]): string[] {
  return buttons
    .filter((button) => button.selected)
    .flatMap((chosen) =>
      buttons.filter((other) => other !== chosen && gap(chosen.box, other.box) < SELECTED_REACH).map((other) => `${chosen.id} ~ ${other.id}`),
    )
}

function reachableFrom(buttons: ButtonSpec[], start: string): Set<string> {
  const boxes = buttons.map((button) => button.box)
  const seen = new Set([buttons.findIndex((button) => button.id === start)])
  for (const index of seen) {
    for (const direction of DIRECTIONS) seen.add(moveFocus(boxes, index, direction))
  }
  return new Set([...seen].map((index) => buttons[index].id))
}

beforeEach(() => {
  shown.buttons = []
})

describe('bố cục cây', () => {
  const layout = treeLayout()
  const center = (id: keyof typeof layout) => ({ x: layout[id].x + layout[id].w / 2, y: layout[id].y + layout[id].h / 2 })

  test('chín ô không chồng nhau và nằm trong 640x360', () => {
    expect(Object.keys(layout).sort()).toEqual([...SLOT_IDS].sort())
    const boxes = Object.values(layout)
    boxes.forEach((a, index) => {
      expect(a.x >= 0 && a.y >= 0 && a.x + a.w <= 640 && a.y + a.h <= 360).toBe(true)
      for (const b of boxes.slice(index + 1)) {
        expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(true)
      }
    })
  })

  test('hai lối đối xứng qua trục từ chiêu gốc tới tuyệt chiêu, buff chung nằm dưới gốc', () => {
    const axis = center('root').y
    expect(center('ultimate').y).toBe(axis)
    for (const pair of [['skillA', 'skillB'], ['buffA', 'buffB'], ['perkA', 'perkB']] as const) {
      expect(center(pair[0]).x).toBe(center(pair[1]).x)
      expect(axis - center(pair[0]).y).toBe(center(pair[1]).y - axis)
      expect(center(pair[0]).y).toBeLessThan(axis)
    }
    expect(center('sharedBuff').x).toBe(center('root').x)
    expect(center('sharedBuff').y).toBeGreaterThan(axis)
    const columns = (['root', 'skillA', 'buffA', 'perkA', 'ultimate'] as const).map((id) => center(id).x)
    expect([...columns].sort((a, b) => a - b)).toEqual(columns)
  })

  test('phím mũi tên đi được từ ô gốc tới mọi ô và tới nút Vào màn kế', async () => {
    const reached = reachableFrom(await artsButtons({ run: inShop() }), 'root')
    expect([...SLOT_IDS, 'learn', 'undo', 'next', 'shop'].filter((id) => !reached.has(id))).toEqual([])
  })

  test('phím mũi tên ở sân tập đi được tới mọi ô và nút Đóng', async () => {
    const reached = reachableFrom(await artsButtons({ run: startTraining('truongCo', 1), from: 'Battle' }), 'root')
    expect([...SLOT_IDS, 'close'].filter((id) => !reached.has(id))).toEqual([])
  })

  test('phím mũi tên đi được tới hai nút gắn buff', async () => {
    await artsButtons({ run: inShop({ learned: { root: 4, sharedBuff: 1 } }) })
    press('sharedBuff')
    const reached = reachableFrom(shown.buttons, 'sharedBuff')
    expect(['bind-0', 'bind-1', 'learn', 'undo'].filter((id) => !reached.has(id))).toEqual([])
  })

  test('phím mũi tên ở Cửa Hàng đi được tới mọi nút', async () => {
    const buttons = await sceneButtons('Shop', { run: inShop({ gold: 999 }) })
    const reached = reachableFrom(buttons, 'buy-0')
    expect(buttons.map((button) => button.id).filter((id) => !reached.has(id))).toEqual([])
  })

  test('viền đang chọn không bị nút bên cạnh che', async () => {
    expect(crowded(await artsButtons({ run: inShop({ learned: { root: 4, sharedBuff: 1 } }) }))).toEqual([])
    press('sharedBuff')
    expect(crowded(shown.buttons)).toEqual([])
    for (const relic of [null, ...RELICS.map((each) => each.id)]) {
      expect(crowded(await sceneButtons('Select', { mode: 'chinhTong', relic }))).toEqual([])
    }
  })

  test('hoàn lại ở ô khác thì chuyển sang đúng ô bị bỏ cấp', async () => {
    await artsButtons({ run: inShop({ exp: 1000, learned: { root: 4 } }) })
    press('skillA')
    press('learn')
    press('root')
    expect(shown.buttons.find((button) => button.id === 'undo')!.label).toContain('cấp 1')
    press('undo')
    expect(selectedSlots()).toEqual(['skillA'])
  })

  test('đổi trang qua lại vẫn giữ ô đang chọn và tiêu điểm ở thẻ', async () => {
    const parts = layoutScene().parts
    const start = vi.fn()
    Object.assign(parts.scene, { key: 'Arts', start })
    const { Arts } = await import('../../src/scenes/Arts')
    const { Shop } = await import('../../src/scenes/Shop')
    const arts = Object.assign(new Arts(), parts) as unknown as { init(d: object): void; create(): void }
    arts.init({ run: inShop() })
    arts.create()
    press('buffA')
    press('shop')
    const shop = Object.assign(new Shop(), layoutScene().parts) as unknown as { init(d: object): void; create(): void; scene: object }
    Object.assign(shop.scene, { key: 'Shop', start })
    shop.init(start.mock.lastCall![1])
    shop.create()
    expect(shown.focusId).toBe('shop')
    press('arts')
    await artsButtons(start.mock.lastCall![1])
    expect(shown.focusId).toBe('arts')
    expect(selectedSlots()).toEqual(['buffA'])
  })

  test('ô khóa giữ biểu tượng rõ, báo khóa bằng ổ khóa và viền', async () => {
    const buttons = await artsButtons({ run: inShop() })
    const node = buttons.find((button) => button.id === 'ultimate')!
    const layout = layoutScene()
    node.face!(layout.parts as unknown as Scene, node.box)
    const icons = layout.shapes.filter((shape) => shape.kind === 'image')
    expect(icons.every((icon) => icon.alpha >= 0.9)).toBe(true)
    expect(icons.map((icon) => icon.texture)).toContain(iconKey('lock'))
    expect(layout.shapes.some((shape) => shape.kind === 'rectangle' && shape.outline !== null)).toBe(true)
  })

  test('ô đang chọn được đánh dấu lâu dài, kể cả khi tiêu điểm đã sang nút', async () => {
    const buttons = await artsButtons({ run: inShop() })
    expect(buttons.filter((button) => SLOT_IDS.includes(button.id as never) && button.selected).map((button) => button.id)).toEqual([
      'root',
    ])
    buttons.find((button) => button.id === 'ultimate')!.onPress()
    expect(shown.buttons.filter((button) => SLOT_IDS.includes(button.id as never) && button.selected).map((button) => button.id)).toEqual([
      'ultimate',
    ])
  })
})

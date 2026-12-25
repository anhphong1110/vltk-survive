import { beforeEach, describe, expect, test, vi } from 'vitest'
import { SLOT_IDS } from '../../src/data/trees/types'
import { startTraining } from '../../src/sim/run'
import { moveFocus, type Direction } from '../../src/view/focus'
import type { ButtonSpec } from '../../src/view/menu'
import { treeLayout } from '../../src/view/treeLayout'
import { inShop } from '../sim/runs'
import { layoutScene } from './layoutScene'

const shown = vi.hoisted(() => ({ buttons: [] as ButtonSpec[] }))

vi.mock('phaser', () => ({ Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown' } } }))
vi.mock('../../src/audio/engine', () => ({ audio: { playTrack: () => {}, play: () => {} } }))
vi.mock('../../src/view/menu', () => ({ createMenu: () => ({ show: (buttons: ButtonSpec[]) => (shown.buttons = buttons) }) }))

const DIRECTIONS: Direction[] = ['left', 'right', 'up', 'down']

async function artsButtons(data: object): Promise<ButtonSpec[]> {
  const { Arts } = await import('../../src/scenes/Arts')
  const scene = Object.assign(new Arts(), layoutScene().parts) as unknown as { init(data: object): void; create(): void }
  scene.init(data)
  scene.create()
  return shown.buttons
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

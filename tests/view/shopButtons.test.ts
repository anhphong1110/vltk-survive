import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { Shop } from '../../src/scenes/Shop'
import type { Run } from '../../src/sim/run'
import { inShop, offer } from '../sim/runs'

vi.mock('phaser', () => ({ Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown' } } }))

class FakeObject {
  private handlers: Record<string, () => void> = {}

  constructor(
    private readonly list: FakeObject[],
    readonly x: number,
    readonly y: number,
    public active = true,
  ) {
    list.push(this)
  }

  on(event: string, handler: () => void) {
    this.handlers[event] = handler
    return this
  }

  emit(event: string) {
    this.handlers[event]?.()
  }

  destroy() {
    this.active = false
    this.handlers = {}
    this.list.splice(this.list.indexOf(this), 1)
  }

  setOrigin = () => this
  setInteractive = () => this
  setFillStyle = () => this
  setStrokeStyle = () => this
}

function openShop(run: Run = inShop({ coins: 500 })) {
  const list: FakeObject[] = []
  const start = vi.fn()
  const record = vi.fn()
  const shop = Object.assign(new Shop(), {
    registry: { get: () => ({ record }) },
    add: {
      rectangle: (x: number, y: number) => new FakeObject(list, x, y),
      text: (x: number, y: number) => new FakeObject(list, x, y),
    },
    children: { list, removeAll: (_skipCallback?: boolean) => list.splice(0) },
    cameras: { main: { setBackgroundColor: () => {} } },
    events: { once: () => {} },
    scene: { start },
  })
  shop.init({ run })
  shop.create()
  const at = (x: number, y: number) => list.find((object) => object.x === x && object.y === y)!
  return { list, start, at, record }
}

const MERGE_FIRST_SLOT = [10, 215] as const
const BUY_FIRST_OFFER = [10, 146] as const
const SELL_SECOND_SLOT = [158, 215] as const

describe('vẽ lại nút trong tiệm', () => {
  beforeEach(() => vi.stubGlobal('window', new EventTarget()))
  afterEach(() => vi.unstubAllGlobals())

  test('nút cũ không còn phản hồi sau khi bán võ công', () => {
    const { at, start } = openShop()
    at(...BUY_FIRST_OFFER).emit('pointerdown')
    const sellButton = at(...SELL_SECOND_SLOT)

    sellButton.emit('pointerdown')

    expect(sellButton.active).toBe(false)
    expect(() => {
      sellButton.emit('pointerover')
      sellButton.emit('pointerdown')
    }).not.toThrow()
    expect(start).not.toHaveBeenCalled()
  })

  test('nút ghép ghi lại một lần ghép', () => {
    const lienLoi = { skillId: 'lienLoi', level: 1 as const }
    const { at, record } = openShop(inShop({ skills: [lienLoi, lienLoi] }))
    expect(record).not.toHaveBeenCalled()

    at(...MERGE_FIRST_SLOT).emit('pointerdown')

    expect(record.mock.calls).toEqual([[{ type: 'merged', level: 2 }]])
  })

  test('mua khi đủ 6 ô ghi lại lần ghép tự động', () => {
    const skills = Array.from({ length: 6 }, () => ({ skillId: 'lienLoi', level: 2 as const }))
    const { at, record } = openShop(inShop({ coins: 500, skills }, [offer({ level: 2 })]))

    at(...BUY_FIRST_OFFER).emit('pointerdown')

    expect(record.mock.calls).toEqual([[{ type: 'merged', level: 3 }]])
  })

  test('mọi đối tượng của lần vẽ trước đều bị hủy', () => {
    const { at, list } = openShop()
    const previous = [...list]

    at(...BUY_FIRST_OFFER).emit('pointerdown')

    expect(previous.filter((object) => object.active)).toEqual([])
  })
})

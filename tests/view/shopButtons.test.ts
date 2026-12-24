import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { Shop } from '../../src/scenes/Shop'
import { inShop } from '../sim/runs'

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

function openShop() {
  const list: FakeObject[] = []
  const start = vi.fn()
  const shop = Object.assign(new Shop(), {
    add: {
      rectangle: (x: number, y: number) => new FakeObject(list, x, y),
      text: (x: number, y: number) => new FakeObject(list, x, y),
    },
    children: { list, removeAll: (_skipCallback?: boolean) => list.splice(0) },
    cameras: { main: { setBackgroundColor: () => {} } },
    events: { once: () => {} },
    scene: { start },
  })
  shop.init({ run: inShop({ coins: 500 }) })
  shop.create()
  const at = (x: number, y: number) => list.find((object) => object.x === x && object.y === y)!
  return { list, start, at }
}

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

  test('mọi đối tượng của lần vẽ trước đều bị hủy', () => {
    const { at, list } = openShop()
    const previous = [...list]

    at(...BUY_FIRST_OFFER).emit('pointerdown')

    expect(previous.filter((object) => object.active)).toEqual([])
  })
})

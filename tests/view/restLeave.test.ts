import { beforeEach, describe, expect, test, vi } from 'vitest'
import { inShop } from '../sim/runs'

const record = vi.hoisted(() => vi.fn(() => []))

vi.mock('phaser', () => ({ Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown' } } }))
vi.mock('../../src/audio/engine', () => ({ audio: { playTrack: () => {}, play: () => {} } }))
vi.mock('../../src/scenes/sessionOf', () => ({ sessionOf: () => ({ record }) }))

interface FakeObject {
  text: string
  active: boolean
  handlers: Record<string, () => void>
}

function fakeScene(key: string) {
  const created: FakeObject[] = []
  const make = (text = ''): unknown => {
    const object: FakeObject = { text, active: true, handlers: {} }
    created.push(object)
    const chain: unknown = new Proxy(object, {
      get: (target, property) => {
        if (property === 'on') return (event: string, handler: () => void) => ((target.handlers[event] = handler), chain)
        if (property === 'destroy') return () => (target.active = false)
        return property in target ? target[property as keyof FakeObject] : () => chain
      },
    })
    return chain
  }
  const parts = {
    add: { rectangle: () => make(), text: (_x: number, _y: number, text: string) => make(text) },
    cameras: { main: { setBackgroundColor: () => {} } },
    children: { list: [] },
    events: { once: () => {} },
    input: { on: () => {} },
    sys: { isActive: () => true },
    scene: { key, pause: vi.fn(), launch: vi.fn(), start: vi.fn(), stop: vi.fn(), resume: vi.fn() },
  }
  const press = (label: string) => {
    const index = created.findLastIndex((object) => object.active && object.text === label)
    created
      .slice(0, index)
      .findLast((object) => object.handlers.pointerdown)!
      .handlers.pointerdown()
  }
  return { parts, press }
}

async function openArts() {
  const { Arts } = await import('../../src/scenes/Arts')
  const { parts, press } = fakeScene('Arts')
  const scene = Object.assign(new Arts(), parts)
  scene.init({ run: inShop() })
  scene.create()
  return { parts, press }
}

async function openRunMenu(data: { from: string; run?: ReturnType<typeof inShop> }) {
  const { RunMenu } = await import('../../src/scenes/RunMenu')
  const { parts, press } = fakeScene('RunMenu')
  const scene = Object.assign(new RunMenu(), parts)
  scene.init(data)
  scene.create()
  return { parts, press }
}

async function openRunMenuFromRest() {
  const arts = await openArts()
  arts.press('Menu (Esc)')
  return openRunMenu(arts.parts.scene.launch.mock.calls[0][1])
}

const ranked = [[{ type: 'ranked', level: 1 }]]

beforeEach(() => {
  record.mockClear()
  vi.stubGlobal('window', { addEventListener: () => {} })
})

describe('rời quãng nghỉ', () => {
  test('vào màn tiếp ghi cấp chiêu đúng một lần', async () => {
    const { press } = await openArts()
    press('Vào màn 2')
    expect(record.mock.calls).toEqual(ranked)
  })

  test('xác nhận bỏ lượt ghi cấp chiêu đúng một lần', async () => {
    const { parts, press } = await openRunMenuFromRest()
    press('Về menu')
    expect(record).not.toHaveBeenCalled()
    press('Bỏ lượt, về menu')
    expect(record.mock.calls).toEqual(ranked)
    expect(parts.scene.start).toHaveBeenCalledWith('Menu')
  })

  test('hủy bỏ lượt thì không ghi', async () => {
    const { press } = await openRunMenuFromRest()
    press('Về menu')
    press('Ở lại')
    press('Chơi tiếp')
    expect(record).not.toHaveBeenCalled()
  })

  test('bỏ lượt giữa trận thì không ghi', async () => {
    const { parts, press } = await openRunMenu({ from: 'Battle' })
    press('Về menu')
    press('Bỏ lượt, về menu')
    expect(record).not.toHaveBeenCalled()
    expect(parts.scene.start).toHaveBeenCalledWith('Menu')
  })
})

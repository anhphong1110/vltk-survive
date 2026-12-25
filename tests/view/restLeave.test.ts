import { beforeEach, describe, expect, test, vi } from 'vitest'
import { startTraining } from '../../src/sim/run'
import { inShop } from '../sim/runs'

const record = vi.hoisted(() => vi.fn(() => []))
const playTrack = vi.hoisted(() => vi.fn())

vi.mock('phaser', () => ({ Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown' } } }))
vi.mock('../../src/audio/engine', () => ({ audio: { playTrack, play: () => {} } }))
vi.mock('../../src/scenes/sessionOf', () => ({ sessionOf: () => ({ record }) }))

interface FakeObject {
  text: string
  active: boolean
  handlers: Record<string, (pointer: { button: number }) => void>
}

function fakeScene(key: string) {
  const created: FakeObject[] = []
  const make = (text = ''): unknown => {
    const object: FakeObject = { text, active: true, handlers: {} }
    created.push(object)
    const chain: unknown = new Proxy(object, {
      get: (target, property) => {
        if (property === 'on')
          return (event: string, handler: FakeObject['handlers'][string]) => ((target.handlers[event] = handler), chain)
        if (property === 'destroy') return () => (target.active = false)
        return property in target ? target[property as keyof FakeObject] : () => chain
      },
    })
    return chain
  }
  const parts = {
    add: { image: () => make(), rectangle: () => make(), text: (_x: number, _y: number, text: string) => make(text) },
    cameras: { main: { setBackgroundColor: () => {}, setOrigin: () => ({ setZoom: () => {} }), getWorldPoint: (x: number, y: number) => ({ x, y }) } },
    scale: { width: 640, on: () => {}, off: () => {} },
    children: { list: [] },
    events: { once: () => {} },
    input: { on: vi.fn() },
    sys: { isActive: () => true },
    scene: { key, pause: vi.fn(), launch: vi.fn(), start: vi.fn(), stop: vi.fn(), resume: vi.fn() },
  }
  const press = (label: string, button = 0) => {
    const index = created.findLastIndex((object) => object.active && object.text === label)
    created
      .slice(0, index)
      .findLast((object) => object.handlers.pointerdown)!
      .handlers.pointerdown({ button })
  }
  const labels = () => created.filter((object) => object.active).map((object) => object.text)
  return { parts, press, labels }
}

async function openArts(fromBattle?: boolean) {
  const { Arts } = await import('../../src/scenes/Arts')
  const { parts, press } = fakeScene('Arts')
  const scene = Object.assign(new Arts(), parts)
  scene.init({ run: inShop(), fromBattle })
  scene.create()
  return { parts, press }
}

async function openResult() {
  const { Result } = await import('../../src/scenes/Result')
  const { parts, press } = fakeScene('Result')
  const scene = Object.assign(new Result(), parts)
  scene.init({ run: { ...inShop(), phase: 'lost' }, fromBattle: true })
  scene.create()
  return { parts, press }
}

async function openRunMenu(data: { from: string; run?: ReturnType<typeof inShop>; training?: ReturnType<typeof inShop> }) {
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

describe('bấm chuột vào nút', () => {
  test.each([1, 2])('nút chuột %i không bấm được nút trong menu', async (button) => {
    const { parts, press } = await openArts()
    press('Vào màn 2', button)
    expect(parts.scene.start).not.toHaveBeenCalled()
  })

  test.each([1, 2])('nút chuột %i bấm ngoài khung tạm dừng không chơi tiếp', async (button) => {
    const { parts } = await openRunMenu({ from: 'Battle' })
    const clickOutside = parts.input.on.mock.calls[0][1]

    clickOutside({ button, x: 0, y: 0 })
    expect(parts.scene.resume).not.toHaveBeenCalled()
    clickOutside({ button: 0, x: 0, y: 0 })
    expect(parts.scene.resume).toHaveBeenCalled()
  })

  test.each([
    ['trang nghỉ', () => openArts(true), 'Vào màn 2'],
    ['trang kết quả', openResult, 'Chơi lại'],
  ])('%s mở từ trận bỏ qua cú bấm dồn trong 0,3 giây', async (_, open, label) => {
    const clock = vi.spyOn(performance, 'now').mockReturnValue(1000)
    const { parts, press } = await open()

    clock.mockReturnValue(1290)
    press(label)
    expect(parts.scene.start).not.toHaveBeenCalled()
    clock.mockReturnValue(1310)
    press(label)
    expect(parts.scene.start).toHaveBeenCalledWith('Battle', expect.anything())
    clock.mockRestore()
  })

  test('phím không bị hoãn', async () => {
    const keys: ((event: object) => void)[] = []
    vi.stubGlobal('window', { addEventListener: (_: string, listener: (event: object) => void) => keys.push(listener) })
    const { parts } = await openResult()

    keys.forEach((listener) => listener({ code: 'Enter', preventDefault: () => {} }))

    expect(parts.scene.start).toHaveBeenCalledWith('Battle', expect.anything())
  })

  test('chuyển giữa Võ Công và Cửa Hàng không bị hoãn', async () => {
    const { parts, press } = await openArts()
    press('Cửa Hàng')
    expect(parts.scene.start).toHaveBeenCalledWith('Shop', expect.not.objectContaining({ fromBattle: true }))
  })
})

describe('rời quãng nghỉ', () => {
  const offered = () => ({ ...inShop({ wave: 2 }), manualOffer: ['nguLoi' as const, 'vanQuan' as const] })

  async function openManuals(fromBattle?: boolean) {
    const { Manuals } = await import('../../src/scenes/Manuals')
    const { parts, press, labels } = fakeScene('Manuals')
    const scene = Object.assign(new Manuals(), parts)
    scene.init({ run: offered(), fromBattle })
    scene.create()
    return { parts, press, labels }
  }

  test.each(['Enter', 'Space'])('trang bí kíp mở từ trận bỏ qua phím %s dồn trong 0,3 giây nhưng vẫn chuyển ô được', async (code) => {
    const keys: ((event: object) => void)[] = []
    vi.stubGlobal('window', { addEventListener: (_: string, listener: (event: object) => void) => keys.push(listener) })
    const clock = vi.spyOn(performance, 'now').mockReturnValue(1000)
    const { parts } = await openManuals(true)
    const type = (key: string) => keys.forEach((listener) => listener({ code: key, preventDefault: () => {} }))

    clock.mockReturnValue(1290)
    type(code)
    expect(parts.scene.start).not.toHaveBeenCalled()
    type('Tab')
    clock.mockReturnValue(1310)
    type(code)
    expect(parts.scene.start).toHaveBeenCalledWith('Arts', expect.objectContaining({ run: expect.objectContaining({ manuals: ['vanQuan'] }) }))
    clock.mockRestore()
  })

  test('trang bí kíp phát nhạc menu', async () => {
    playTrack.mockClear()
    await openManuals()
    expect(playTrack).toHaveBeenCalledWith('menu')
  })

  test('còn lời mời thì nút vào màn đổi thành chọn bí kíp', async () => {
    const { Arts } = await import('../../src/scenes/Arts')
    const { parts, press, labels } = fakeScene('Arts')
    const scene = Object.assign(new Arts(), parts)
    scene.init({ run: offered() })
    scene.create()

    expect(labels()).not.toContain('Vào màn 3')
    press('Chọn bí kíp')
    expect(parts.scene.start).toHaveBeenCalledWith('Manuals', expect.objectContaining({ run: offered() }))
    expect(record).not.toHaveBeenCalled()
  })

  test('chọn một bí kíp rồi về trang Võ Công', async () => {
    const { parts, press } = await openManuals()
    press('Lôi Đình Vạn Quân')
    expect(parts.scene.start).toHaveBeenCalledWith('Arts', expect.objectContaining({ run: expect.objectContaining({ manuals: ['vanQuan'], manualOffer: [] }) }))
  })

  test('chưa chọn thì không vào được màn kế', async () => {
    const { parts, press } = await openManuals()
    press('Chọn một bí kíp')
    expect(parts.scene.start).not.toHaveBeenCalled()
  })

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

  test('rời sân tập từ menu không ghi gì', async () => {
    const { parts, press } = await openRunMenu({ from: 'Battle', training: startTraining('truongCo', 1) })
    press('Về menu')
    press('Bỏ lượt, về menu')
    expect(record).not.toHaveBeenCalled()
    expect(parts.scene.start).toHaveBeenCalledWith('Menu')
  })

  test('Võ Công ở sân tập: không vào màn kế, không sang cửa hàng, đóng lại về đúng trận', async () => {
    const training = startTraining('truongCo', 1)
    const menu = await openRunMenu({ from: 'Battle', training })
    menu.press('Võ Công')
    expect(menu.parts.scene.launch).toHaveBeenCalledWith('Arts', { from: 'Battle', run: training })

    const { Arts } = await import('../../src/scenes/Arts')
    const { parts, press, labels } = fakeScene('Arts')
    const scene = Object.assign(new Arts(), parts)
    scene.init({ run: training, from: 'Battle' })
    scene.create()

    expect(labels().filter((label) => label.startsWith('Vào màn') || label === 'Cửa Hàng')).toEqual([])
    press('Nâng cấp')
    press('Đóng')
    expect(parts.scene.resume).toHaveBeenCalledWith('Battle', { run: expect.objectContaining({ learned: { root: 2 } }) })
    expect(parts.scene.start).not.toHaveBeenCalled()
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

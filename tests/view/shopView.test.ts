import { describe, expect, test, vi } from 'vitest'
import { shopView } from '../../src/view/shopView'
import { inShop, offer } from '../sim/runs'

vi.mock('phaser', () => ({ Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown' } } }))

describe('món trong tiệm', () => {
  test('tên, loại, giá và nút mua theo vàng đang có', () => {
    const offers = [offer(), offer({ gearId: 'giayCo' }), offer({ gearId: 'canLongVan' }), offer({ sold: true })]
    const view = shopView(inShop({ gold: 60 }, offers))
    expect(view.offers[0]).toMatchObject({ name: 'Cán Gỗ Táo', kind: 'Vũ khí · Thường', price: 60, buyLabel: 'Mua', canBuy: true, canLock: true })
    expect(view.offers[1]).toMatchObject({ name: 'Giày Cỏ', comparison: ['Tốc chạy 0 → 10'] })
    expect(view.offers[2]).toMatchObject({ buyLabel: 'Thiếu vàng', canBuy: false })
    expect(view.offers[3]).toMatchObject({ buyLabel: 'Đã bán', canBuy: false, canLock: false })
  })

  test('so sánh với món đang mặc, nêu cả chỉ số mất đi và tiền bán món cũ', () => {
    const run = inShop({ worn: { weapon: 'canGoTao' } }, [offer({ gearId: 'canSatNguoi' }), offer({ gearId: 'dayQuanTay' })])
    const [iron, wrap] = shopView(run).offers
    expect(iron).toMatchObject({ comparison: ['Sát thương 8 → 18'], refund: 30 })
    expect(wrap.comparison).toEqual(['Sát thương 8 → 0', 'Tốc đánh 0 → 8'])
  })

  test('chỉ số phần trăm và hồi khinh công có đơn vị', () => {
    const run = inShop({}, [offer({ gearId: 'ngocHuyetDu' }), offer({ gearId: 'xaCapVai' })])
    const [gem, wraps] = shopView(run).offers
    expect(gem.comparison).toEqual(['Hút máu 0% → 0,9%', 'Máu 0 → 15'])
    expect(wraps.comparison).toEqual(['Hồi khinh công 0 giây → -0,3 giây'])
  })
})

describe('đồ đang mặc, đổi hàng', () => {
  test('luôn đủ 5 chỗ mặc', () => {
    const { worn } = shopView(inShop({ worn: { boots: 'giayCo' } }))
    expect(worn.map((each) => each.slot)).toEqual(['Vũ khí', 'Áo', 'Mũ', 'Giày', 'Trang sức'])
    expect(worn[3]).toEqual({ slot: 'Giày', gearId: 'giayCo', name: 'Giày Cỏ', description: 'Tốc chạy +10', element: 'Thủy', hidden: 'Chưa mở: Tốc chạy +6', linked: false })
    expect(worn[0]).toEqual({ slot: 'Vũ khí', gearId: null, name: null, description: '', element: '', hidden: '', linked: false })
  })

  test('giá đổi hàng và khi nào đổi được', () => {
    expect(shopView(inShop({ gold: 13 }))).toMatchObject({ wave: 1, gold: 13, rerollPrice: 13, canReroll: true })
    expect(shopView(inShop({ gold: 12 })).canReroll).toBe(false)
  })
})

function fakeScene() {
  const keydown: ((event: object) => void)[] = []
  vi.stubGlobal('window', { addEventListener: (_type: string, listener: (event: object) => void) => keydown.push(listener) })
  const created: { active: boolean; handlers: Record<string, (pointer: { button: number }) => void>; text?: string }[] = []
  const make = (text?: string): unknown => {
    const object = { active: true, handlers: {} as Record<string, (pointer: { button: number }) => void>, text }
    created.push(object)
    const chain: Record<string, unknown> = new Proxy(object as unknown as Record<string, unknown>, {
      get(target, key) {
        if (key === 'on')
          return (event: string, handler: (pointer: { button: number }) => void) => ((object.handlers[event] = handler), chain)
        if (key === 'destroy') return () => (object.active = false)
        return key in target ? target[key as string] : () => chain
      },
    })
    return chain
  }
  const scene = {
    add: { image: () => make(), rectangle: () => make(), text: (_x: number, _y: number, text: string) => make(text) },
    cameras: { main: { setBackgroundColor: () => {}, setOrigin: () => ({ setZoom: () => {} }) } },
    scale: { width: 640, on: () => {}, off: () => {} },
    children: { list: [] as { destroy(): void }[] },
    events: { once: () => {} },
    sys: { isActive: vi.fn(() => true) },
    scene: { key: 'Shop', pause: vi.fn(), launch: vi.fn(), start: vi.fn() },
  }
  const addRectangle = scene.add.rectangle
  const addText = scene.add.text
  const addImage = scene.add.image
  const track = <T,>(object: T) => (scene.children.list.push(object as { destroy(): void }), object)
  scene.add.image = () => track(addImage())
  scene.add.rectangle = () => track(addRectangle())
  scene.add.text = (x, y, text) => track(addText(x, y, text))
  const press = (code: string) => keydown.forEach((listener) => listener({ code, preventDefault: () => {} }))
  const button = (label: string) => {
    const index = created.findLastIndex((object) => object.active && object.text === label)
    return created.slice(0, index).findLast((object) => object.handlers.pointerdown)!
  }
  return { scene, created, press, button }
}

async function openShop() {
  const { Shop } = await import('../../src/scenes/Shop')
  const fake = fakeScene()
  const shop = Object.assign(new Shop(), fake.scene)
  const run = inShop({ gold: 100 })
  shop.init({ run })
  shop.create()
  return { ...fake, shop, run }
}

vi.mock('../../src/audio/engine', () => ({ audio: { playTrack: () => {}, play: () => {} } }))
vi.mock('../../src/scenes/sessionOf', () => ({ sessionOf: () => ({ record: () => [] }) }))

describe('nút ở trang Cửa Hàng', () => {
  test('mua thì vẽ lại, nút cũ bị hủy', async () => {
    const { created, button } = await openShop()
    const before = created.length
    button('Mua').handlers.pointerdown({ button: 0 })
    expect(created.slice(0, before).every((object) => !object.active)).toBe(true)
    expect(created.length).toBeGreaterThan(before)
  })

  test('Esc và nút Menu mở menu tạm dừng', async () => {
    const { shop, run, press, button } = await openShop()
    press('Escape')
    button('Menu (Esc)').handlers.pointerdown({ button: 0 })
    expect(shop.scene.launch.mock.calls).toEqual([
      ['RunMenu', { from: 'Shop', run }],
      ['RunMenu', { from: 'Shop', run }],
    ])
  })

  test('nút Thông tin mở bảng thông tin, sang Võ Công giữ nguyên ván', async () => {
    const { shop, run, button } = await openShop()
    button('Thông tin').handlers.pointerdown({ button: 0 })
    expect(shop.scene.launch).toHaveBeenCalledWith('ShopInfo', { from: 'Shop', run })
    button('Võ Công').handlers.pointerdown({ button: 0 })
    expect(shop.scene.start).toHaveBeenCalledWith('Arts', { run, focusId: 'arts' })
  })

  test('cảnh đang tạm dừng thì bỏ qua phím', async () => {
    const { shop, press } = await openShop()
    shop.sys.isActive = vi.fn(() => false)
    press('Escape')
    expect(shop.scene.launch).not.toHaveBeenCalled()
  })
})

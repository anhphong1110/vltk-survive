import { beforeAll, describe, expect, test, vi } from 'vitest'
import { gearById } from '../../src/data/gear'
import { GEAR_SETS } from '../../src/data/gearSets'
import { createProgress, type Progress } from '../../src/rules/milestones'
import { createSession, type Session } from '../../src/save/session'
import { createStore } from '../../src/save/store'
import { startRun } from '../../src/sim/run'
import type { ButtonSpec } from '../../src/view/menu'
import { collectionRows } from '../../src/view/collectionView'
import { inShop, offer } from '../sim/runs'
import { layoutScene } from './layoutScene'

const shown = vi.hoisted(() => ({ buttons: [] as ButtonSpec[] }))

vi.mock('phaser', () => ({ Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown' } } }))
vi.mock('../../src/audio/engine', () => ({ audio: { playTrack: () => {}, play: () => {} } }))
vi.mock('../../src/view/menu', () => ({ createMenu: () => ({ show: (buttons: ButtonSpec[]) => (shown.buttons = buttons) }) }))

const set = GEAR_SETS[0]

interface Screen {
  init?(data: object): void
  create(): void
}

function open(screen: object, session: object, data: object = {}) {
  const layout = layoutScene(session)
  const scene = { start: vi.fn(), pause: vi.fn(), launch: vi.fn() }
  const opened = Object.assign(screen, layout.parts, { scene }) as unknown as Screen
  opened.init?.(data)
  opened.create()
  const press = (id: string) => shown.buttons.find((button) => button.id === id)!.onPress()
  const texts = () => layout.shapes.filter((shape) => shape.active && shape.kind === 'text').map((shape) => shape.content)
  return { scene, press, texts }
}

function memorySession(): { session: Session; reload(): Progress } {
  const items = new Map<string, string>()
  const storage = {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  }
  return { session: createSession(createStore(storage)), reload: () => createStore(storage).load().progress }
}

beforeAll(() => {
  vi.stubGlobal('window', { addEventListener: () => {} })
})

describe('hàng sưu tập', () => {
  test('sưu tầm đủ không tự cấp thành tích mặc đủ', () => {
    const progress = { ...createProgress(), foundGear: [...set.pieceIds] }
    const row = collectionRows(progress).find((r) => r.id === set.id)!

    expect(row.count).toBe(5)
    expect(row.firstCharacter).toBeUndefined()
    expect(startRun('truongCo', 'chinhTong', 1).worn).toEqual({})
  })

  test('mỗi bộ tách món đã có, món còn thiếu và người mặc trọn đầu tiên', () => {
    const progress: Progress = {
      ...createProgress(),
      foundGear: [set.pieceIds[1], 'rangSoi', set.pieceIds[3]],
      firstFullSet: { huyenVu: 'truongCo' },
    }

    const [thienLoi, huyenVu] = collectionRows(progress)

    expect(thienLoi).toEqual({
      id: 'thienLoi',
      name: 'Thiên Lôi',
      found: [set.pieceIds[1], set.pieceIds[3]],
      missing: [set.pieceIds[0], set.pieceIds[2], set.pieceIds[4]],
      count: 2,
    })
    expect(huyenVu).toMatchObject({ count: 0, found: [], firstCharacter: 'truongCo' })
  })
})

describe('cửa hàng ghi sưu tập', () => {
  const run = inShop({ gold: 200 }, [offer({ gearId: 'khanMatMeo' }), offer({ gearId: 'canLongVan' })])

  test('mua thành công được lưu ngay, không cần vào trận', async () => {
    const { Shop } = await import('../../src/scenes/Shop')
    const { session, reload } = memorySession()

    open(new Shop(), session, { run }).press('buy-0')

    expect(reload().foundGear).toEqual(['khanMatMeo'])
  })

  test('xem, khóa, đổi hàng và mua hỏng không ghi gì', async () => {
    const { Shop } = await import('../../src/scenes/Shop')
    const { session, reload } = memorySession()
    const shop = open(new Shop(), session, { run })

    shop.press('view-0')
    shop.press('lock-0')
    shop.press('buy-1')
    shop.press('reroll')

    expect(reload()).toEqual(createProgress())
  })
})

describe('trang bộ sưu tập', () => {
  const session = (progress: Partial<Progress>) => ({ progress: { ...createProgress(), ...progress } })
  const names = set.pieceIds.map((id) => gearById(id).name)

  test('tách đã sưu tầm đủ với đã kích hoạt trọn bộ, chỉ để xem', async () => {
    const { Collection } = await import('../../src/scenes/Collection')

    const found = open(new Collection(), session({ foundGear: [...set.pieceIds] }))

    expect(found.texts()).toEqual(expect.arrayContaining([...names, 'Đã sưu tầm đủ 5/5 món', 'Chưa kích hoạt trọn bộ']))
    expect(found.texts().filter((text) => text.startsWith('Đã kích hoạt'))).toEqual([])
    expect(shown.buttons.map((button) => button.id)).toEqual(['tab-gear', 'tab-relics', 'back'])

    const worn = open(new Collection(), session({ foundGear: [set.pieceIds[0]], firstFullSet: { thienLoi: 'truongCo' } }))

    expect(worn.texts()).toEqual(expect.arrayContaining(['Sưu tầm 1/5 món', 'Đã kích hoạt trọn bộ · đầu tiên: Trương Cổ']))
  })

  test('thẻ Bảo vật hiện lịch sử bảo vật, Quay lại về menu', async () => {
    const { Collection } = await import('../../src/scenes/Collection')
    const page = open(new Collection(), session({ relics: ['hoPhuHacLam'] }))

    page.press('tab-relics')

    expect(page.texts()).toEqual(expect.arrayContaining(['Hổ Phù Hắc Lâm', '???', 'Hồng Đăng Nương Tử giữ món này']))
    expect(page.texts()).not.toContain('Thiên Lôi')
    page.press('back')
    expect(page.scene.start).toHaveBeenCalledWith('Menu')
  })
})

import { describe, expect, test } from 'vitest'
import { gearById } from '../../src/data/gear'
import { GEAR_SETS } from '../../src/data/gearSets'
import { browserStorage, createSession, type Session } from '../../src/save/session'
import { createStore } from '../../src/save/store'
import { buy, type Run } from '../../src/sim/run'
import { gearEvents } from '../../src/sim/runEvents'
import { inShop, offer } from '../sim/runs'

function memoryStorage(initial?: string) {
  const items = new Map<string, string>(initial === undefined ? [] : [['docBoGiangHo', initial]])
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  }
}

const fail = () => {
  throw new Error('SecurityError')
}

const open = (storage: Parameters<typeof createStore>[0]) => createSession(createStore(storage))

describe('createSession', () => {
  test('record lưu ngay, nên thoát giữa ván vẫn giữ số quái đã hạ', () => {
    const storage = memoryStorage()
    const session = open(storage)
    session.record({ type: 'kills', count: 40 })
    session.record({ type: 'kills', count: 2 })

    expect(open(storage).progress.kills).toBe(42)
  })

  test('record trả về nhân vật vừa mở và báo đúng một lần', () => {
    const session = open(memoryStorage())

    expect(session.record({ type: 'ranked', level: 10 })).toEqual(['aLinh'])
    expect(session.record({ type: 'ranked', level: 10 })).toEqual([])
    expect(session.takeNotices()).toEqual([{ type: 'unlocked', characterId: 'aLinh' }])
    expect(session.takeNotices()).toEqual([])
  })

  test('tùy chọn được lưu ngay', () => {
    const storage = memoryStorage()
    const settings = { reduceFlash: true, screenShake: false, music: 0.3, sfx: 0 }
    open(storage).updateSettings(settings)

    expect(open(storage).progress.settings).toEqual(settings)
  })

  test('dữ liệu hỏng được báo một lần', () => {
    const session = open(memoryStorage('{hỏng'))

    expect(session.takeNotices()).toEqual([{ type: 'corrupt' }])
    session.record({ type: 'kills', count: 1 })
    expect(session.takeNotices()).toEqual([])
  })

  test.each([
    ['không có kho', null],
    ['kho bị chặn', { getItem: fail, setItem: fail }],
  ])('%s: tiến trình vẫn dùng được và chỉ báo một lần', (_, storage) => {
    const session = open(storage)
    expect(session.takeNotices()).toEqual([{ type: 'unavailable' }])

    session.record({ type: 'kills', count: 600 })
    session.record({ type: 'kills', count: 400 })
    session.updateSettings({ ...session.progress.settings, reduceFlash: true })

    expect(session.progress.kills).toBe(1000)
    expect(session.progress.unlocked).toContain('hongLac')
    expect(session.progress.settings.reduceFlash).toBe(true)
    expect(session.takeNotices()).toEqual([{ type: 'unlocked', characterId: 'hongLac' }])
  })

  test('lưu thất bại về sau được báo một lần', () => {
    const session = open({ getItem: () => null, setItem: fail })
    expect(session.takeNotices()).toEqual([])

    session.record({ type: 'kills', count: 1 })
    expect(session.takeNotices()).toEqual([{ type: 'unsaved' }])
    session.record({ type: 'kills', count: 1 })
    expect(session.takeNotices()).toEqual([])
    expect(session.progress.kills).toBe(2)
  })
})

describe('lịch sử trang bị', () => {
  const [thienLoi] = GEAR_SETS
  const [last, ...rest] = thienLoi.pieceIds
  const almost = Object.fromEntries(rest.map((id) => [gearById(id).slot, id]))

  function purchase(session: Session, run: Run): Run {
    const after = buy(run, 0)!
    for (const event of gearEvents(run, after)) session.record(event)
    return after
  }

  test('mua xong bỏ cuộc ngay, hoặc bán lại rồi thua, lịch sử vẫn còn', () => {
    const storage = memoryStorage()
    const session = open(storage)
    const bought = purchase(session, inShop({ gold: 999 }, [offer({ gearId: 'khanMatMeo' })]))
    expect(open(storage).progress.foundGear).toEqual(['khanMatMeo'])

    const swapped = purchase(session, { ...bought, shop: { offers: [offer({ gearId: 'khanVan' })], rerolls: 0 } })
    session.record({ type: 'kills', count: 3 })

    expect(swapped.worn.hat).toBe('khanVan')
    expect(open(storage).progress.foundGear).toEqual(['khanVan', 'khanMatMeo'])
  })

  test('mặc trọn lần thứ hai bằng người khác không đổi tên người đầu tiên', () => {
    const storage = memoryStorage()
    const session = open(storage)

    for (const characterId of ['truongCo', 'bachSuong']) {
      purchase(session, inShop({ characterId, gold: 999, worn: almost }, [offer({ gearId: last })]))
    }

    expect(open(storage).progress.firstFullSet).toEqual({ thienLoi: 'truongCo' })
    expect(open(storage).progress.foundGear).toEqual([last])
  })
})

describe('browserStorage', () => {
  test('trả về localStorage, hoặc null khi đọc nó đã ném lỗi', () => {
    const localStorage = memoryStorage() as unknown as Storage

    expect(browserStorage({ localStorage })).toBe(localStorage)
    expect(browserStorage({ get localStorage(): Storage { return fail() } })).toBeNull()
  })
})

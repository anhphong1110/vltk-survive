import { describe, expect, test } from 'vitest'
import { applyEvent, createProgress } from '../../src/rules/milestones'
import { createStore } from '../../src/save/store'
import { startRun } from '../../src/sim/run'

const VERSION_ONE =
  '{"version":1,"kills":2345,"bestWave":{"chinhTong":12,"dungHop":20,"loanVo":3},"wins":{"bachSuong":["dungHop"]},"unlocked":["truongCo","bachSuong","lucTranNhac","hongLac","toYen","saMan"],"settings":{"reduceFlash":true,"screenShake":false,"music":0.25,"sfx":0}}'

function memoryStorage(initial: string) {
  const items = new Map<string, string>([['docBoGiangHo', initial]])
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  }
}

const old = JSON.parse(VERSION_ONE)
const VERSION_TWO = JSON.stringify({ ...old, version: 2, relics: ['hoPhuHacLam'] })
const kept = { ...old, version: 3, relics: [], foundGear: [], firstFullSet: {} }

describe('dữ liệu lưu phiên bản 3', () => {
  test('dữ liệu v1 thật giữ nguyên kills, bestWave, wins, unlocked, settings, các mục mới rỗng', () => {
    expect(createStore(memoryStorage(VERSION_ONE)).load()).toEqual({ progress: kept, warning: null })
  })

  test('nạp v1 rồi lưu lại thành v3, nạp lần nữa không cảnh báo', () => {
    const storage = memoryStorage(VERSION_ONE)
    const store = createStore(storage)
    store.save(store.load().progress)

    expect(JSON.parse(storage.getItem('docBoGiangHo')!).version).toBe(3)
    expect(createStore(storage).load()).toEqual({ progress: kept, warning: null })
  })

  test('bản v2 giữ lịch sử Hổ Phù nhưng ván mới vẫn tay trắng', () => {
    const { progress } = createStore(memoryStorage(VERSION_TWO)).load()

    expect(progress).toEqual({ ...kept, relics: ['hoPhuHacLam'] })
    expect(startRun('truongCo', 'chinhTong', 1)).toMatchObject({ wave: 1, gold: 0, worn: {}, relics: [] })
  })

  test('mã lạ và trùng bị bỏ qua, phần còn lại giữ nguyên, không báo hỏng', () => {
    const saved = JSON.stringify({
      ...kept,
      relics: ['laLung', 'hoPhuHacLam', 7, 'hoPhuHacLam'],
      foundGear: ['canGoTao', 'kiemGo', 'canGoTao', 3],
      firstFullSet: { thienLoi: 'truongCo', huyenVu: 'aiDo', huyetMa: 'toYen' },
    })

    expect(createStore(memoryStorage(saved)).load()).toEqual({
      progress: { ...kept, relics: ['hoPhuHacLam'], foundGear: ['canGoTao'], firstFullSet: { thienLoi: 'truongCo' } },
      warning: null,
    })
  })

  test.each([
    ['version 4', JSON.stringify({ ...kept, version: 4 })],
    ['JSON hỏng', '{"version":3,'],
  ])('%s thì báo corrupt như cũ', (_, saved) => {
    expect(createStore(memoryStorage(saved)).load()).toEqual({ progress: createProgress(), warning: 'corrupt' })
  })

  test.each([
    ['không phải danh sách', JSON.stringify({ ...kept, relics: 'x', foundGear: 'canGoTao', firstFullSet: ['thienLoi'] })],
    ['thiếu', JSON.stringify({ ...old, version: 3 })],
  ])('mục sưu tập %s: giữ tiến trình với mục rỗng', (_, saved) => {
    expect(createStore(memoryStorage(saved)).load()).toEqual({ progress: kept, warning: null })
  })

  test('bảo vật tìm lại không bị ghi trùng', () => {
    const found = { type: 'relicFound', relicId: 'hoPhuHacLam' } as const
    const once = applyEvent(createProgress(), found).progress

    expect(applyEvent(once, found).progress.relics).toEqual(['hoPhuHacLam'])
  })
})

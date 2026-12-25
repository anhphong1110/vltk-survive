import { describe, expect, test } from 'vitest'
import { applyEvent, createProgress } from '../../src/rules/milestones'
import { createStore } from '../../src/save/store'

const VERSION_ONE =
  '{"version":1,"kills":2345,"bestWave":{"chinhTong":12,"dungHop":20,"loanVo":3},"wins":{"bachSuong":["dungHop"]},"unlocked":["truongCo","bachSuong","lucTranNhac","hongLac","toYen","saMan"],"settings":{"reduceFlash":true,"screenShake":false,"music":0.25,"sfx":0}}'

function memoryStorage(initial: string) {
  const items = new Map<string, string>([['docBoGiangHo', initial]])
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  }
}

const kept = { ...JSON.parse(VERSION_ONE), version: 2 }

describe('dữ liệu lưu phiên bản 2', () => {
  test('dữ liệu v1 thật giữ nguyên kills, bestWave, wins, unlocked, settings và có relics rỗng', () => {
    expect(createStore(memoryStorage(VERSION_ONE)).load()).toEqual({ progress: { ...kept, relics: [] }, warning: null })
  })

  test('nạp v1 rồi lưu lại thành v2, nạp lần nữa không cảnh báo', () => {
    const storage = memoryStorage(VERSION_ONE)
    const store = createStore(storage)
    store.save(store.load().progress)

    expect(JSON.parse(storage.getItem('docBoGiangHo')!).version).toBe(2)
    expect(createStore(storage).load()).toEqual({ progress: { ...kept, relics: [] }, warning: null })
  })

  test('mã bảo vật lạ bị bỏ qua, phần còn lại giữ nguyên, không báo hỏng', () => {
    const saved = JSON.stringify({ ...kept, relics: ['laLung', 'hoPhuHacLam', 7, 'hoPhuHacLam'] })

    expect(createStore(memoryStorage(saved)).load()).toEqual({ progress: { ...kept, relics: ['hoPhuHacLam'] }, warning: null })
  })

  test.each([
    ['version 3', JSON.stringify({ ...kept, version: 3, relics: [] })],
    ['JSON hỏng', '{"version":2,'],
  ])('%s thì báo corrupt như cũ', (_, saved) => {
    expect(createStore(memoryStorage(saved)).load()).toEqual({ progress: createProgress(), warning: 'corrupt' })
  })

  test.each([
    ['relics không phải danh sách', JSON.stringify({ ...kept, relics: 'hoPhuHacLam' })],
    ['v2 thiếu relics', JSON.stringify(kept)],
  ])('%s: giữ tiến trình với relics rỗng', (_, saved) => {
    expect(createStore(memoryStorage(saved)).load()).toEqual({ progress: { ...kept, relics: [] }, warning: null })
  })

  test('bảo vật tìm lại không bị ghi trùng', () => {
    const found = { type: 'relicFound', relicId: 'hoPhuHacLam' } as const
    const once = applyEvent(createProgress(), found).progress

    expect(applyEvent(once, found).progress.relics).toEqual(['hoPhuHacLam'])
  })
})

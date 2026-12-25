import { describe, expect, test } from 'vitest'
import { browserStorage, createSession } from '../../src/save/session'
import { createStore } from '../../src/save/store'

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

describe('browserStorage', () => {
  test('trả về localStorage, hoặc null khi đọc nó đã ném lỗi', () => {
    const localStorage = memoryStorage() as unknown as Storage

    expect(browserStorage({ localStorage })).toBe(localStorage)
    expect(browserStorage({ get localStorage(): Storage { return fail() } })).toBeNull()
  })
})

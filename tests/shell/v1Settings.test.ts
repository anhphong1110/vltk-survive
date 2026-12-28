import { describe, expect, test } from 'vitest'
import type { SettingsSave, StorageAdapter } from '../../src/contracts/storage.ts'
import { defaultSettings, MemoryStorageAdapter, createSaveStore } from '../../src/save/index.ts'
import { importV1Settings } from '../../src/shell/v1Settings.ts'

const V1_KEY = 'docBoGiangHo'
const V1_SETTINGS = { music: 0.2, sfx: 0.4, reduceFlash: true, screenShake: false }

function v1Text(settings: unknown): string {
  return JSON.stringify({ version: 3, kills: 900, wins: { thieulam: ['normal'] }, settings })
}

function boot(text: string | null, touch = false) {
  const storage = new MemoryStorageAdapter()
  if (text !== null) storage.setItem(V1_KEY, text)
  const saves = createSaveStore(storage)
  importV1Settings(storage, saves, touch)
  return { storage, saves, loaded: saves.load('settings') }
}

describe('importV1Settings', () => {
  test('carries over the four v1 options and nothing else', () => {
    const { loaded, storage } = boot(v1Text(V1_SETTINGS))
    expect(loaded.status).toBe('loaded')
    expect(loaded.data).toEqual({
      ...defaultSettings(),
      autoAim: false,
      musicVolume: 0.2,
      sfxVolume: 0.4,
      reduceFlash: true,
      screenShake: false,
    })
    expect(storage.getItem('vltk2.meta')).toBeNull()
    expect(storage.getItem('vltk2.history')).toBeNull()
  })

  test.each([true, false])('keeps the auto-aim default of the device (touch %s)', (touch) => {
    expect(boot(v1Text(V1_SETTINGS), touch).loaded.data.autoAim).toBe(touch)
  })

  test('never writes to the v1 key', () => {
    const text = v1Text({ ...V1_SETTINGS, music: 7 })
    expect(boot(text).storage.getItem(V1_KEY)).toBe(text)
  })

  test.each([
    ['music', 7, 'musicVolume'],
    ['music', -0.1, 'musicVolume'],
    ['music', null, 'musicVolume'],
    ['sfx', '1', 'sfxVolume'],
    ['reduceFlash', 1, 'reduceFlash'],
    ['screenShake', 'false', 'screenShake'],
  ] as const)('drops only %s when it is %s', (field, bad, target) => {
    const { data } = boot(v1Text({ ...V1_SETTINGS, [field]: bad })).loaded
    const expected: SettingsSave = {
      ...defaultSettings(),
      autoAim: false,
      musicVolume: 0.2,
      sfxVolume: 0.4,
      reduceFlash: true,
      screenShake: false,
      [target]: defaultSettings()[target],
    }
    expect(data).toEqual(expected)
  })

  test.each([
    ['no v1 save', null],
    ['bad JSON', '{"settings":'],
    ['null', 'null'],
    ['an array', '[]'],
    ['no settings', JSON.stringify({ version: 3, kills: 1 })],
    ['null settings', v1Text(null)],
    ['only unusable fields', v1Text({ music: 7, sfx: '1' })],
  ])('leaves the settings slot empty with %s', (_case, text) => {
    expect(boot(text).loaded.status).toBe('empty')
  })

  test('leaves settings chosen in the new game alone', () => {
    const storage = new MemoryStorageAdapter()
    storage.setItem(V1_KEY, v1Text(V1_SETTINGS))
    const saves = createSaveStore(storage)
    const chosen = { ...defaultSettings(), musicVolume: 0.9 }
    saves.save('settings', chosen)
    importV1Settings(storage, saves, false)
    expect(saves.load('settings').data).toEqual(chosen)
  })

  test('imports nothing when only the v1 save cannot be read', () => {
    const memory = new MemoryStorageAdapter()
    memory.setItem(V1_KEY, v1Text(V1_SETTINGS))
    const storage: StorageAdapter = {
      getItem: (key) => {
        if (key === V1_KEY) throw new Error('denied')
        return memory.getItem(key)
      },
      setItem: (key, value) => memory.setItem(key, value),
      removeItem: (key) => memory.removeItem(key),
    }
    const saves = createSaveStore(storage)
    expect(() => importV1Settings(storage, saves, false)).not.toThrow()
    expect(saves.load('settings').status).toBe('empty')
  })

  test('does not throw when storage cannot be read', () => {
    const storage: StorageAdapter = {
      getItem: () => {
        throw new Error('denied')
      },
      setItem: () => {
        throw new Error('denied')
      },
      removeItem: () => {},
    }
    expect(() => importV1Settings(storage, createSaveStore(storage), false)).not.toThrow()
  })
})

describe('the reduce flash setting', () => {
  test('a v2 save without it still loads untouched', () => {
    const { reduceFlash: _, ...old } = { ...defaultSettings(), musicVolume: 0.3 }
    const storage = new MemoryStorageAdapter()
    storage.setItem('vltk2.settings', JSON.stringify({ schemaVersion: 1, data: old }))
    expect(createSaveStore(storage).load('settings')).toEqual({ status: 'loaded', data: old })
  })

  test('a damaged value is dropped', () => {
    const storage = new MemoryStorageAdapter()
    const data = { ...defaultSettings(), reduceFlash: 'yes' }
    storage.setItem('vltk2.settings', JSON.stringify({ schemaVersion: 1, data }))
    expect(createSaveStore(storage).load('settings')).toEqual({ status: 'repaired', data: defaultSettings() })
  })
})

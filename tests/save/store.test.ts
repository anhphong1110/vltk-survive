import { describe, expect, it } from 'vitest'
import { createProgress, type Progress } from '../../src/rules/milestones'
import { createStore } from '../../src/save/store'

function memoryStorage(initial?: string) {
  const items = new Map<string, string>(initial === undefined ? [] : [['docBoGiangHo', initial]])
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  }
}

const blocked = () => {
  throw new Error('SecurityError')
}

const fresh = { progress: createProgress(), warning: null }
const corrupt = { progress: createProgress(), warning: 'corrupt' }
const unavailable = { progress: createProgress(), warning: 'unavailable' }

describe('createStore', () => {
  it('loads what it saved under the docBoGiangHo key', () => {
    const storage = memoryStorage()
    const progress: Progress = {
      version: 3,
      relics: ['hoPhuHacLam'],
      foundGear: ['canGoTao', 'khanMatMeo'],
      firstFullSet: { thienLoi: 'truongCo' },
      kills: 1234,
      bestWave: { chinhTong: 20, dungHop: 7, loanVo: 0 },
      wins: { bachSuong: ['chinhTong'] },
      unlocked: [...createProgress().unlocked, 'saMan'],
      settings: { reduceFlash: true, screenShake: false, music: 0, sfx: 1 },
    }
    expect(createStore(storage).save(progress)).toBe(true)
    expect([...storage.items.keys()]).toEqual(['docBoGiangHo'])
    expect(createStore(storage).load()).toEqual({ progress, warning: null })
  })

  it('starts fresh without a warning on the first run', () => {
    expect(createStore(memoryStorage()).load()).toEqual(fresh)
  })

  const valid = createProgress()

  it.each([
    ['broken JSON', '{hỏng'],
    ['another version', JSON.stringify({ ...valid, version: 4 })],
    ['null', 'null'],
    ['a missing field', JSON.stringify({ version: 1 })],
    ['text kills', JSON.stringify({ ...valid, kills: '10' })],
    ['a missing mode', JSON.stringify({ ...valid, bestWave: { chinhTong: 1, dungHop: 1 } })],
    ['array wins', JSON.stringify({ ...valid, wins: [] })],
    ['an unknown won mode', JSON.stringify({ ...valid, wins: { bachSuong: ['other'] } })],
    ['non-text unlocked', JSON.stringify({ ...valid, unlocked: [1] })],
    ['null settings', JSON.stringify({ ...valid, settings: null })],
    ['text volume', JSON.stringify({ ...valid, settings: { ...valid.settings, music: 'loud' } })],
    ['numeric toggle', JSON.stringify({ ...valid, settings: { ...valid.settings, screenShake: 1 } })],
    ['a missing starting character', JSON.stringify({ ...valid, unlocked: valid.unlocked.slice(1) })],
    ['an unknown character', JSON.stringify({ ...valid, unlocked: [...valid.unlocked, 'ai'] })],
    ['negative kills', JSON.stringify({ ...valid, kills: -1 })],
    ['fractional kills', JSON.stringify({ ...valid, kills: 1.5 })],
    ['a negative wave', JSON.stringify({ ...valid, bestWave: { ...valid.bestWave, loanVo: -1 } })],
    ['a fractional wave', JSON.stringify({ ...valid, bestWave: { ...valid.bestWave, loanVo: 2.5 } })],
    ['a wave past the last', JSON.stringify({ ...valid, bestWave: { ...valid.bestWave, loanVo: 21 } })],
    ['a volume above 1', JSON.stringify({ ...valid, settings: { ...valid.settings, music: 1.1 } })],
    ['a negative volume', JSON.stringify({ ...valid, settings: { ...valid.settings, sfx: -0.1 } })],
  ])('reports %s as corrupt and starts fresh', (_, saved) => {
    expect(createStore(memoryStorage(saved)).load()).toEqual(corrupt)
  })

  it('reports missing storage as unavailable', () => {
    const store = createStore(null)
    expect(store.load()).toEqual(unavailable)
    expect(store.save(createProgress())).toBe(false)
  })

  it('reports throwing storage as unavailable', () => {
    const store = createStore({ getItem: blocked, setItem: blocked })
    expect(store.load()).toEqual(unavailable)
    expect(store.save(createProgress())).toBe(false)
  })
})

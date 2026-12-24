import { MODE_IDS, type ModeId } from '../data/types'
import { createProgress, type Progress, type Settings } from '../rules/milestones'

const SAVE_KEY = 'docBoGiangHo'

type SaveStorage = Pick<Storage, 'getItem' | 'setItem'>

export type LoadWarning = 'corrupt' | 'unavailable' | null

export interface Store {
  load(): { progress: Progress; warning: LoadWarning }
  save(progress: Progress): boolean
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isWonModes(value: unknown): boolean {
  return Array.isArray(value) && value.every((mode) => MODE_IDS.includes(mode as ModeId))
}

function isSettings(value: unknown): value is Settings {
  return (
    isRecord(value) &&
    typeof value.reduceFlash === 'boolean' &&
    typeof value.screenShake === 'boolean' &&
    Number.isFinite(value.music) &&
    Number.isFinite(value.sfx)
  )
}

function isProgress(value: unknown): value is Progress {
  if (!isRecord(value)) return false
  const { version, kills, bestWave, wins, unlocked, settings } = value
  return (
    version === 1 &&
    Number.isFinite(kills) &&
    isRecord(bestWave) &&
    MODE_IDS.every((mode) => Number.isFinite(bestWave[mode])) &&
    isRecord(wins) &&
    Object.values(wins).every(isWonModes) &&
    Array.isArray(unlocked) &&
    unlocked.every((id) => typeof id === 'string') &&
    isSettings(settings)
  )
}

function parseProgress(text: string): Progress | null {
  try {
    const value: unknown = JSON.parse(text)
    return isProgress(value) ? value : null
  } catch {
    return null
  }
}

export function createStore(storage: SaveStorage | null): Store {
  return {
    load() {
      const unavailable = { progress: createProgress(), warning: 'unavailable' as const }
      if (!storage) return unavailable
      let text: string | null
      try {
        text = storage.getItem(SAVE_KEY)
      } catch {
        return unavailable
      }
      if (text === null) return { progress: createProgress(), warning: null }
      const progress = parseProgress(text)
      return progress ? { progress, warning: null } : { progress: createProgress(), warning: 'corrupt' }
    },
    save(progress) {
      if (!storage) return false
      try {
        storage.setItem(SAVE_KEY, JSON.stringify(progress))
        return true
      } catch {
        return false
      }
    },
  }
}

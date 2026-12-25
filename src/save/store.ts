import { CHARACTERS } from '../data/characters'
import { STARTING_CHARACTERS } from '../data/milestones'
import { MODE_IDS, type ModeId } from '../data/types'
import { FINAL_WAVE } from '../data/waves'
import { createProgress, type Progress, type Settings } from '../rules/milestones'
import { isRecord, migrate } from './migrate'

const SAVE_KEY = 'docBoGiangHo'

type SaveStorage = Pick<Storage, 'getItem' | 'setItem'>

export type LoadWarning = 'corrupt' | 'unavailable' | null

export interface Store {
  load(): { progress: Progress; warning: LoadWarning }
  save(progress: Progress): boolean
}

function isWonModes(value: unknown): boolean {
  return Array.isArray(value) && value.every((mode) => MODE_IDS.includes(mode as ModeId))
}

function isCount(value: unknown, max = Number.MAX_SAFE_INTEGER): boolean {
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) <= max
}

function isVolume(value: unknown): boolean {
  return typeof value === 'number' && value >= 0 && value <= 1
}

function isUnlocked(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.every((id) => CHARACTERS.some((character) => character.id === id)) &&
    STARTING_CHARACTERS.every((id) => value.includes(id))
  )
}

function isSettings(value: unknown): value is Settings {
  return (
    isRecord(value) &&
    typeof value.reduceFlash === 'boolean' &&
    typeof value.screenShake === 'boolean' &&
    isVolume(value.music) &&
    isVolume(value.sfx)
  )
}

function isProgress(value: unknown): value is Progress {
  if (!isRecord(value)) return false
  const { version, kills, bestWave, wins, unlocked, settings, relics, foundGear, firstFullSet } = value
  return (
    version === 3 &&
    Array.isArray(relics) &&
    Array.isArray(foundGear) &&
    isRecord(firstFullSet) &&
    isCount(kills) &&
    isRecord(bestWave) &&
    MODE_IDS.every((mode) => isCount(bestWave[mode], FINAL_WAVE)) &&
    isRecord(wins) &&
    Object.values(wins).every(isWonModes) &&
    isUnlocked(unlocked) &&
    isSettings(settings)
  )
}

function parseProgress(text: string): Progress | null {
  try {
    const value = migrate(JSON.parse(text))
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

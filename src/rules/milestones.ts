import { MILESTONES, STARTING_CHARACTERS, type UnlockCondition } from '../data/milestones'
import type { CharacterId, ModeId, RelicId } from '../data/types'

export interface Settings {
  reduceFlash: boolean
  screenShake: boolean
  music: number
  sfx: number
}

export interface Progress {
  version: 3
  relics: RelicId[]
  foundGear: string[]
  firstFullSet: Partial<Record<string, CharacterId>>
  kills: number
  bestWave: Record<ModeId, number>
  wins: Record<string, ModeId[]>
  unlocked: string[]
  settings: Settings
}

export type RunEvent =
  | { type: 'kills'; count: number }
  | { type: 'waveCleared'; wave: number; mode: ModeId }
  | { type: 'ranked'; level: number }
  | { type: 'bossKilled'; hpRatio: number }
  | { type: 'won'; characterId: string; mode: ModeId }
  | { type: 'relicFound'; relicId: RelicId }
  | { type: 'gearFound'; gearId: string }
  | { type: 'setCompleted'; setId: string; characterId: CharacterId }

export function createProgress(): Progress {
  return {
    version: 3,
    relics: [],
    foundGear: [],
    firstFullSet: {},
    kills: 0,
    bestWave: { chinhTong: 0, dungHop: 0, loanVo: 0 },
    wins: {},
    unlocked: [...STARTING_CHARACTERS],
    settings: { reduceFlash: false, screenShake: true, music: 0.6, sfx: 0.8 },
  }
}

function record(progress: Progress, event: RunEvent): Progress {
  switch (event.type) {
    case 'kills':
      return { ...progress, kills: progress.kills + event.count }
    case 'waveCleared': {
      const best = Math.max(progress.bestWave[event.mode], event.wave)
      return { ...progress, bestWave: { ...progress.bestWave, [event.mode]: best } }
    }
    case 'won': {
      const won = progress.wins[event.characterId] ?? []
      if (won.includes(event.mode)) return progress
      return { ...progress, wins: { ...progress.wins, [event.characterId]: [...won, event.mode] } }
    }
    case 'relicFound':
      if (progress.relics.includes(event.relicId)) return progress
      return { ...progress, relics: [...progress.relics, event.relicId] }
    case 'gearFound':
      if (progress.foundGear.includes(event.gearId)) return progress
      return { ...progress, foundGear: [...progress.foundGear, event.gearId] }
    case 'setCompleted':
      if (progress.firstFullSet[event.setId]) return progress
      return { ...progress, firstFullSet: { ...progress.firstFullSet, [event.setId]: event.characterId } }
    default:
      return progress
  }
}

function isMet(condition: UnlockCondition, progress: Progress, event: RunEvent): boolean {
  switch (condition.type) {
    case 'kills':
      return progress.kills >= condition.count
    case 'wave':
      return Math.max(...Object.values(progress.bestWave)) >= condition.wave
    case 'rank':
      return event.type === 'ranked' && event.level >= condition.level
    case 'bossKill':
      return event.type === 'bossKilled' && event.hpRatio < condition.belowHpRatio
    case 'win':
      return event.type === 'won'
  }
}

export function applyEvent(progress: Progress, event: RunEvent): { progress: Progress; newlyUnlocked: string[] } {
  const recorded = record(progress, event)
  const newlyUnlocked = MILESTONES.filter(
    ({ characterId, condition }) => !recorded.unlocked.includes(characterId) && isMet(condition, recorded, event),
  ).map(({ characterId }) => characterId)
  return { progress: { ...recorded, unlocked: [...recorded.unlocked, ...newlyUnlocked] }, newlyUnlocked }
}

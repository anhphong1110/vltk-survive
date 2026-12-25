import { BOSS_STATS } from '../data/bosses'
import { CHARACTERS, characterById } from '../data/characters'
import { MILESTONES, type MilestoneDef, type UnlockCondition } from '../data/milestones'
import { RELICS } from '../data/relics'
import { MODE_IDS, type RelicId } from '../data/types'
import type { Progress } from '../rules/milestones'
import { laterStageNote } from './noticeText'

export interface MilestoneRow {
  name: string
  description: string
  status: string
  unlocked: boolean
}

export interface WinRow {
  name: string
  unlocked: boolean
  wins: boolean[]
}

export interface RelicSlot {
  id: RelicId
  owned: boolean
  title: string
  detail: string
}

export function relicSlots({ relics }: Progress): RelicSlot[] {
  return RELICS.map(({ id, name, description, boss }) =>
    relics.includes(id)
      ? { id, owned: true, title: name, detail: description }
      : { id, owned: false, title: '???', detail: `${BOSS_STATS[boss].name} giữ món này` },
  )
}

export function milestoneRows(progress: Progress): MilestoneRow[] {
  return MILESTONES.map((milestone) => milestoneRow(milestone, progress))
}

export function winRows({ unlocked, wins }: Progress): WinRow[] {
  return CHARACTERS.map(({ id, name }) => ({
    name,
    unlocked: unlocked.includes(id),
    wins: MODE_IDS.map((mode) => wins[id]?.includes(mode) ?? false),
  }))
}

function milestoneRow({ characterId, description, condition }: MilestoneDef, progress: Progress): MilestoneRow {
  const unlocked = progress.unlocked.includes(characterId)
  const status = unlocked ? `Đã mở${laterStageNote(characterId)}` : progressText(condition, progress)
  return { name: characterById(characterId).name, description, status, unlocked }
}

function progressText(condition: UnlockCondition, { kills, bestWave }: Progress): string {
  if (condition.type === 'kills') return `${Math.min(kills, condition.count)}/${condition.count} quái`
  if (condition.type === 'wave') return `Màn ${Math.min(Math.max(...Object.values(bestWave)), condition.wave)}/${condition.wave}`
  return 'Chưa đạt'
}

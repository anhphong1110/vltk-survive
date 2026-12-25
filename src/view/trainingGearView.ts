import { gearById } from '../data/gear'
import { GEAR_SETS } from '../data/gearSets'
import { GEAR_SLOTS, type GearSlot } from '../data/types'
import { loadoutOf } from '../sim/loadout'
import type { Run } from '../sim/run'
import { activeSets, elementName, hiddenLine, SLOT_NAMES, type ActiveSet } from './gearText'
import { formatNumber } from './statText'

export interface GearChoice {
  gearId: string | null
  label: string
  detail: string
  selected: boolean
}

export interface TrainingGearRow {
  slot: GearSlot
  name: string
  choices: GearChoice[]
  hidden: string
}

export interface TrainingGearView {
  rows: TrainingGearRow[]
  sets: ActiveSet[]
  stats: string[]
}

export function trainingGearView(run: Run): TrainingGearView {
  const { stats } = loadoutOf(run).build
  return {
    rows: GEAR_SLOTS.map((slot) => gearRow(run, slot)),
    sets: activeSets(run.worn),
    stats: [
      `Máu ${formatNumber(stats.hp)}`,
      `Giáp ${formatNumber(stats.armor)}`,
      `Sát thương ${formatNumber(stats.damage)}%`,
      `Chí mạng ${formatNumber(stats.crit * 100)}%`,
    ],
  }
}

function gearRow(run: Run, slot: GearSlot): TrainingGearRow {
  const worn = run.worn[slot] ?? null
  const pieces = GEAR_SETS.map((set) => {
    const gearId = set.pieceIds.find((id) => gearById(id).slot === slot)!
    return { gearId, label: gearById(gearId).name, detail: `${set.name} · ${elementName(gearId)}`, selected: worn === gearId }
  })
  const bare = { gearId: null, label: 'Bỏ', detail: '', selected: worn === null }
  const line = hiddenLine(run.worn, slot)
  const hidden = `${SLOT_NAMES[slot]} · ${line ? `${line.reason} · ${line.bonus}` : 'chưa mặc'}`
  return { slot, name: SLOT_NAMES[slot], choices: [...pieces, bare], hidden }
}

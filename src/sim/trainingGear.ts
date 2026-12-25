import { gearById } from '../data/gear'
import { GEAR_SETS, type GearSet } from '../data/gearSets'
import type { GearSlot } from '../data/types'
import type { Worn } from '../rules/gear'
import type { Run } from './run'

function dress(run: Run, worn: Worn): Run | null {
  return run.training ? { ...run, worn } : null
}

export function equipTraining(run: Run, slot: GearSlot, gearId: string | null): Run | null {
  if (gearId && gearById(gearId).slot !== slot) return null
  const { [slot]: _, ...rest } = run.worn
  return dress(run, gearId ? { ...rest, [slot]: gearId } : rest)
}

export function equipTrainingSet(run: Run, setId: GearSet['id']): Run | null {
  const set = GEAR_SETS.find(({ id }) => id === setId)!
  return dress(run, Object.fromEntries(set.pieceIds.map((id) => [gearById(id).slot, id])))
}

export function clearTrainingGear(run: Run): Run | null {
  return dress(run, {})
}

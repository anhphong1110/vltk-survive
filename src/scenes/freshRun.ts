import { startRun, type Run } from '../sim/run'
import type { ModeId, RelicId } from '../data/types'

export function freshRun(characterId: string, mode: ModeId, relic: RelicId | null): Run {
  return startRun(characterId, mode, Date.now() >>> 0, relic)
}

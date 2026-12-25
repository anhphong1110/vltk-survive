import { startRun, type Run } from '../sim/run'
import type { ModeId } from '../data/types'

export function freshRun(characterId: string, mode: ModeId): Run {
  return startRun(characterId, mode, Date.now() >>> 0)
}

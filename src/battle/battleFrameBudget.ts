import { createFrameBudget } from './frameBudget.ts'

const PAUSE_MS = 50

export function createBattleFrameBudget() {
  const budget = createFrameBudget()
  let previous: { nowMs: number; battleSeconds: number } | null = null
  let stillMs = 0
  let stillFrames: number[] = []
  return {
    get lean() {
      return budget.lean
    },
    restart() {
      budget.interrupt(2)
      stillFrames = []
    },
    record(nowMs: number, battleSeconds: number) {
      const last = previous
      previous = { nowMs, battleSeconds }
      if (!last) return
      const frameMs = nowMs - last.nowMs
      if (battleSeconds === last.battleSeconds) {
        stillMs += frameMs
        if (stillMs <= PAUSE_MS) stillFrames.push(frameMs)
        return
      }
      if (stillMs > PAUSE_MS) budget.interrupt()
      else for (const still of stillFrames) budget.record(still)
      stillFrames = []
      stillMs = 0
      budget.record(frameMs)
    },
  }
}

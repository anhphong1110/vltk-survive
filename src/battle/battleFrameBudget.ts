import { createFrameBudget } from './frameBudget.ts'

const PAUSE_MS = 50

export function createBattleFrameBudget() {
  const budget = createFrameBudget()
  let previous: { nowMs: number; battleSeconds: number } | null = null
  let stillMs = 0
  return {
    get lean() {
      return budget.lean
    },
    restart() {
      budget.interrupt(2)
    },
    record(nowMs: number, battleSeconds: number) {
      const last = previous
      previous = { nowMs, battleSeconds }
      if (!last) return
      const frameMs = nowMs - last.nowMs
      if (battleSeconds === last.battleSeconds) {
        stillMs += frameMs
        return
      }
      if (stillMs > PAUSE_MS) budget.interrupt()
      stillMs = 0
      budget.record(frameMs)
    },
  }
}

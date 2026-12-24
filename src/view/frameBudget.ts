export interface FrameBudget {
  readonly lean: boolean
  record(frameMs: number): void
  interrupt(): void
}

const WINDOW_MS = 1000
const SLOW_MS = 18
const FAST_MS = 17.5
const STALL_MS = 250
const CALM_WINDOWS = 3
const MOST_CALM_WINDOWS = 60
const RELAPSE_WINDOWS = 5

export function createFrameBudget(): FrameBudget {
  let lean = false
  let skipping = true
  let total = 0
  let frames = 0
  let calm = 0
  let patience = CALM_WINDOWS
  let sinceRecovery = Number.POSITIVE_INFINITY

  function judge(average: number): void {
    if (lean) {
      calm = average < FAST_MS ? calm + 1 : 0
      if (calm < patience) return
      lean = false
      sinceRecovery = 0
    } else if (average > SLOW_MS) {
      patience = sinceRecovery < RELAPSE_WINDOWS ? Math.min(patience * 2, MOST_CALM_WINDOWS) : CALM_WINDOWS
      lean = true
      calm = 0
    } else {
      sinceRecovery++
    }
  }

  return {
    get lean() {
      return lean
    },
    record(frameMs) {
      if (skipping) {
        skipping = false
        return
      }
      if (frameMs > STALL_MS) return
      total += frameMs
      frames++
      if (total < WINDOW_MS) return
      judge(total / frames)
      total = 0
      frames = 0
    },
    interrupt() {
      skipping = true
      total = 0
      frames = 0
    },
  }
}

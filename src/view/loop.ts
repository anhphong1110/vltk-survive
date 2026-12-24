import { STEP } from '../sim/arena'

export interface Loop {
  advance(deltaMs: number): void
  pause(): void
  resume(): void
  readonly paused: boolean
}

const STEP_MS = STEP * 1000
const MAX_STEPS = 5
const TOLERANCE_MS = 1e-6

export function createLoop(step: () => void): Loop {
  let pending = 0
  let paused = false

  return {
    advance(deltaMs) {
      if (paused) return
      pending = Math.min(pending + deltaMs, MAX_STEPS * STEP_MS)
      while (!paused && pending >= STEP_MS - TOLERANCE_MS) {
        pending -= STEP_MS
        step()
      }
    },
    pause() {
      paused = true
      pending = 0
    },
    resume() {
      paused = false
    },
    get paused() {
      return paused
    },
  }
}

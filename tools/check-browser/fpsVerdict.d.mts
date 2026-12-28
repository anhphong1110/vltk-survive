export interface FpsRun {
  fps: number
  leanFrames: number
  flames: { min: number; max: number }
}

export function fpsFailures(run: FpsRun, rules: { minFps: number; needsFlames: boolean }): string[]

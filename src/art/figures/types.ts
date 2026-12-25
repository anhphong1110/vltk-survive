export type Motion = 'idle' | 'run' | 'dash' | 'cast' | 'runCast'
export type Facing = 'front'
export type FrameKey = `${Motion}-${Facing}/${number}`

export const MOTION_FRAMES: Record<Motion, number> = { idle: 4, run: 8, dash: 1, cast: 3, runCast: 8 }

export interface Figure {
  feet: number
  tall: number
}

export const feetBelow = (radius: number) => radius - 2

export const frameKey = (motion: Motion, facing: Facing, index: number): FrameKey => `${motion}-${facing}/${index}`

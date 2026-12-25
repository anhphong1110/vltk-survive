import type { Pen } from '../pen'

export type Motion = 'idle' | 'run' | 'dash' | 'cast' | 'runCast'
export type Facing = 'front' | 'back'
export type FrameKey = `${Motion}-${Facing}/${number}`

export const MOTION_FRAMES: Record<Motion, number> = { idle: 4, run: 8, dash: 1, cast: 3, runCast: 8 }

export interface Look {
  accent: string
  tier: 0 | 1 | 2 | 3
}

export interface Figure {
  width: number
  height: number
  originY: number
  facings: Facing[]
  motions: Motion[]
  frames?: Partial<Record<Motion, number>>
  paint(pen: Pen, frame: FrameKey, look: Look): void
}

export interface FoeFigure extends Figure {
  feetY: number
  tall: number
}

export const feetBelow = (radius: number) => radius - 2

export const framesOf = (figure: Figure, motion: Motion) => figure.frames?.[motion] ?? MOTION_FRAMES[motion]

export const frameKey = (motion: Motion, facing: Facing, index: number): FrameKey => `${motion}-${facing}/${index}`

export function parseFrame(frame: FrameKey): { motion: Motion; facing: Facing; index: number } {
  const [motion, facing, index] = frame.split(/[-/]/)
  return { motion: motion as Motion, facing: facing as Facing, index: Number(index) }
}

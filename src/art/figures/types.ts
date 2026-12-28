export type Motion = 'idle' | 'run' | 'dash' | 'cast' | 'runCast'

export const MOTION_FRAMES: Readonly<Record<Motion, number>> = { idle: 4, run: 8, dash: 1, cast: 3, runCast: 8 }

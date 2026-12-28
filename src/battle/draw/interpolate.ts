export const STILL_SU = 0.01

export const interpolate = (previous: number, current: number, alpha: number): number =>
  previous + (current - previous) * alpha

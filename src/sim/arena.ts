export const STEP = 1 / 60
export const VIEW = { w: 640, h: 360 } as const
export const ARENA = { w: 960, h: 540 } as const

export interface Point {
  x: number
  y: number
}

export interface Rect extends Point {
  w: number
  h: number
}

const TIMER_TOLERANCE = 1e-9

export function countdown(seconds: number): number {
  const left = seconds - STEP
  return left > TIMER_TOLERANCE ? left : 0
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

export function viewRect(hero: Point): Rect {
  return {
    x: clamp(hero.x - VIEW.w / 2, 0, ARENA.w - VIEW.w),
    y: clamp(hero.y - VIEW.h / 2, 0, ARENA.h - VIEW.h),
    w: VIEW.w,
    h: VIEW.h,
  }
}

export function isInside(rect: Rect, { x, y }: Point): boolean {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h
}

export function circlesTouch(a: Point & { radius: number }, b: Point & { radius: number }): boolean {
  const reach = a.radius + b.radius
  return (a.x - b.x) ** 2 + (a.y - b.y) ** 2 <= reach ** 2
}

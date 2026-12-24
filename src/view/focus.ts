export interface Box {
  x: number
  y: number
  w: number
  h: number
}

export type Direction = 'left' | 'right' | 'up' | 'down'

export type MenuCommand =
  | { type: 'move'; direction: Direction }
  | { type: 'step'; step: 1 | -1 }
  | { type: 'activate' }
  | { type: 'back' }

const GAP_WEIGHT = 3
const DRIFT_WEIGHT = 0.1

const DIRECTION_KEYS: Record<string, Direction> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
}
const ACTIVATE_KEYS = ['Enter', 'NumpadEnter', 'Space']

export function menuKey(code: string, shiftHeld: boolean, repeat: boolean): MenuCommand | null {
  const direction = DIRECTION_KEYS[code]
  if (direction) return { type: 'move', direction }
  if (code === 'Tab') return { type: 'step', step: shiftHeld ? -1 : 1 }
  if (repeat) return null
  if (ACTIVATE_KEYS.includes(code)) return { type: 'activate' }
  return code === 'Escape' ? { type: 'back' } : null
}

export function stepFocus(count: number, current: number, step: 1 | -1): number {
  return (current + step + count) % count
}

export function moveFocus(boxes: readonly Box[], current: number, direction: Direction): number {
  const from = boxes[current]
  let best = current
  let bestCost = Number.POSITIVE_INFINITY
  boxes.forEach((to, index) => {
    const cost = travelCost(from, to, direction)
    if (cost < bestCost) {
      best = index
      bestCost = cost
    }
  })
  return best
}

function travelCost(from: Box, to: Box, direction: Direction): number {
  const horizontal = direction === 'left' || direction === 'right'
  const sign = direction === 'left' || direction === 'up' ? -1 : 1
  const dx = to.x + to.w / 2 - (from.x + from.w / 2)
  const dy = to.y + to.h / 2 - (from.y + from.h / 2)
  const along = (horizontal ? dx : dy) * sign
  if (along <= 0) return Number.POSITIVE_INFINITY
  const gap = horizontal ? spanGap(from.y, from.h, to.y, to.h) : spanGap(from.x, from.w, to.x, to.w)
  const drift = Math.abs(horizontal ? dy : dx)
  return along + gap * GAP_WEIGHT + drift * DRIFT_WEIGHT
}

function spanGap(start: number, length: number, otherStart: number, otherLength: number): number {
  return Math.max(0, otherStart - (start + length), start - (otherStart + otherLength))
}

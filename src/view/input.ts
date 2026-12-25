import type { Side } from '../rules/buffs'
import type { Point } from '../sim/arena'
import type { Input } from '../sim/world'

export interface InputState {
  press(code: string, metaHeld?: boolean): void
  release(code: string): void
  point(at: Point | null): void
  cast(side: Side): void
  clear(): void
  read(): Input
}

const LEFT = ['KeyA', 'ArrowLeft']
const RIGHT = ['KeyD', 'ArrowRight']
const UP = ['KeyW', 'ArrowUp']
const DOWN = ['KeyS', 'ArrowDown']
const DASH = 'Space'
const META = ['MetaLeft', 'MetaRight']

export function createInputState(): InputState {
  const held = new Set<string>()
  let dashQueued = false
  let buffsQueued: [boolean, boolean] = [false, false]
  let aim: Point | null = null
  const axis = (negative: string[], positive: string[]) => {
    const pressed = (codes: string[]) => (codes.some((code) => held.has(code)) ? 1 : 0)
    return (pressed(positive) - pressed(negative)) as Input['x']
  }

  const clear = () => {
    held.clear()
    dashQueued = false
    buffsQueued = [false, false]
  }

  return {
    press(code, metaHeld = false) {
      if (META.includes(code)) return clear()
      if (metaHeld) return
      if (code === DASH && !held.has(code)) dashQueued = true
      held.add(code)
    },
    release(code) {
      if (META.includes(code)) return clear()
      held.delete(code)
    },
    point(at) {
      aim = at && { x: at.x, y: at.y }
    },
    cast(side) {
      buffsQueued[side] = true
    },
    clear,
    read() {
      const input = { x: axis(LEFT, RIGHT), y: axis(UP, DOWN), dash: dashQueued, aim, buffs: buffsQueued }
      dashQueued = false
      buffsQueued = [false, false]
      return input
    },
  }
}

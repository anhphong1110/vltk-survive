import type { Input } from '../sim/world'

export interface InputState {
  press(code: string): void
  release(code: string): void
  clear(): void
  read(): Input
}

const LEFT = ['KeyA', 'ArrowLeft']
const RIGHT = ['KeyD', 'ArrowRight']
const UP = ['KeyW', 'ArrowUp']
const DOWN = ['KeyS', 'ArrowDown']
const DASH = 'Space'

export function createInputState(): InputState {
  const held = new Set<string>()
  let dashQueued = false
  const axis = (negative: string[], positive: string[]) => {
    const pressed = (codes: string[]) => (codes.some((code) => held.has(code)) ? 1 : 0)
    return (pressed(positive) - pressed(negative)) as Input['x']
  }

  return {
    press(code) {
      if (code === DASH && !held.has(code)) dashQueued = true
      held.add(code)
    },
    release(code) {
      held.delete(code)
    },
    clear() {
      held.clear()
      dashQueued = false
    },
    read() {
      const input = { x: axis(LEFT, RIGHT), y: axis(UP, DOWN), dash: dashQueued }
      dashQueued = false
      return input
    },
  }
}

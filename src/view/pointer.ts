import type { Side } from '../rules/buffs'
import { viewRect, VIEW, type Point, type Rect } from '../sim/arena'

export const CROSSHAIR_CURSOR = crosshairCursor()

export interface Pointer {
  move(clientX: number, clientY: number, rect: Rect): void
  leave(): void
  aimFrom(hero: Point): Point | null
}

export function createPointer(): Pointer {
  let onView: Point | null = null

  return {
    move(clientX, clientY, rect) {
      const x = ((clientX - rect.x) / rect.w) * VIEW.w
      const y = ((clientY - rect.y) / rect.h) * VIEW.h
      onView = x >= 0 && x <= VIEW.w && y >= 0 && y <= VIEW.h ? { x, y } : null
    },
    leave() {
      onView = null
    },
    aimFrom(hero) {
      if (!onView) return null
      const view = viewRect(hero)
      return { x: view.x + onView.x, y: view.y + onView.y }
    },
  }
}

export function buffSide({ button, ctrlKey }: { button: number; ctrlKey: boolean }): Side | null {
  if (button === 0) return ctrlKey ? 1 : 0
  return button === 2 ? 1 : null
}

function crosshairCursor(): string {
  const lines = 'M16 2v9M16 21v9M2 16h9M21 16h9'
  const stroke = (color: string, width: number) =>
    `<path d="${lines}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/><circle cx="16" cy="16" r="7" fill="none" stroke="${color}" stroke-width="${width}"/>`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32">${stroke('#140f11', 5)}${stroke('#ffffff', 2)}</svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 16 16, crosshair`
}

import type { Rect } from './arena'

export interface Cast {
  pushed: Set<number>
  burst: Set<number>
  bounds: Rect | null
  seal?: Cast
  struck?: Set<number>
}

export function newCast(bounds: Rect | null = null): Cast {
  return { pushed: new Set(), burst: new Set(), bounds }
}

import type { Point } from '../sim/arena'
import type { Enemy } from '../sim/world'

export interface Twins {
  note(enemies: readonly Enemy[]): void
  fallen(enemies: readonly Enemy[], at: Point): number
}

export function createTwins(): Twins {
  const seen = new Map<number, Point>()
  return {
    note(enemies) {
      for (const { kind, rank, x, y } of enemies) {
        if (kind === 'songSu') seen.set(rank, { x, y })
      }
    },
    fallen(enemies, at) {
      const alive = new Set(enemies.filter(({ kind }) => kind === 'songSu').map(({ rank }) => rank))
      const distance = (point: Point) => Math.hypot(point.x - at.x, point.y - at.y)
      const [nearest] = [...seen].filter(([rank]) => !alive.has(rank)).sort(([, a], [, b]) => distance(a) - distance(b))
      if (!nearest) return 0
      seen.delete(nearest[0])
      return nearest[0]
    },
  }
}

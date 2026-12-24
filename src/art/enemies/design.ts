import { BASE_PALETTE, ELEMENT_EYES } from '../palette'
import { animate, CLEAR, createGrid, outlined, type Action, type PixelGrid, type Side } from '../pixels'
import type { EnemyArt } from './types'

export interface Motion {
  lift: number
  swing: number
  look: number
}

export interface Design {
  width: number
  height: number
  ground: number
  radius: number
  palette: Record<string, string>
  paint(grid: PixelGrid, motion: Motion): void
  shards: string[][]
}

const PHASES: Record<Action, number[]> = { idle: [0, 2], run: [0, 1, 2, 3], dash: [1] }
const LIFT = [0, 2, 0, 1]
const SWING = [-1, 0, 1, 0]
const LOOK: Record<Side, number> = { down: 0, up: 0, left: -1, right: 1 }
const STATUS_GAP = 6

export function enemyArt({ width, height, ground, radius, palette, paint, shards }: Design): EnemyArt {
  const frames = animate((action, side, index) => {
    const phase = PHASES[action][index]
    const grid = createGrid(width, height)
    paint(grid, { lift: LIFT[phase], swing: SWING[phase], look: LOOK[side] })
    return outlined(grid)
  })
  const centre = ground - radius + 2
  const top = Math.min(...Object.values(frames).flat().map((rows) => rows.findIndex((row) => row !== CLEAR.repeat(width))))
  return {
    sprite: {
      width,
      height,
      palette: { ...BASE_PALETTE, k: '#1c0f10', E: ELEMENT_EYES.tho.bright, e: ELEMENT_EYES.tho.dim, ...palette },
      frames,
    },
    eyes: { bright: 'E', dim: 'e' },
    originY: centre / height,
    statusOffset: centre - top - radius + STATUS_GAP,
    shards,
  }
}

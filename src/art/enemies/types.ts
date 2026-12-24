import type { PixelSprite } from '../pixels'

export interface EnemyArt {
  sprite: PixelSprite
  eyes: { bright: string; dim: string }
  shards: string[][]
  originY: number
  statusOffset: number
}

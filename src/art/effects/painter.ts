import type { Point } from '../point.ts'
import type { Glyph } from './glyphs/index.ts'

export type EffectShape = 'disc' | 'ring' | 'square' | 'diamond' | 'glow' | 'soft' | 'halo' | Glyph

export type GroundMatrix = { spin: number; scaleX: number; scaleY: number; tilt: number }

export interface SpriteOptions {
  alpha?: number
  angle?: number
  scale?: number
  width?: number
  height?: number
  originX?: number
  originY?: number
  tint?: number
  flip?: boolean
  matrix?: GroundMatrix
  // half angle of the ground cone, from the sprite's origin, that stays visible
  wedge?: number
}

export interface EffectPainter {
  draw(shape: EffectShape, x: number, y: number, width: number, height: number, color: number, alpha?: number, angle?: number): void
  line(from: Point, to: Point, width: number, color: number, alpha?: number): void
  sprite(key: string, frame: string | number, x: number, y: number, options?: SpriteOptions): void
}

export function flashAlpha(alpha: number, reduceFlash: boolean): number {
  return reduceFlash ? alpha * 0.35 : alpha
}

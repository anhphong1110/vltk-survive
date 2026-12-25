import type { Point } from '../../sim/arena'
import type { Glyph } from './glyphs'

export type EffectShape = 'disc' | 'ring' | 'square' | 'diamond' | 'glow' | 'soft' | 'halo' | Glyph

export interface SpriteOptions {
  alpha?: number
  angle?: number
  scale?: number
  width?: number
  height?: number
  originY?: number
  tint?: number
  flip?: boolean
}

export interface EffectPainter {
  draw(shape: EffectShape, x: number, y: number, width: number, height: number, color: number, alpha?: number, angle?: number): void
  line(from: Point, to: Point, width: number, color: number, alpha?: number): void
  sprite(key: string, frame: string | number, x: number, y: number, options?: SpriteOptions): void
}

export function flashAlpha(alpha: number, reduceFlash: boolean): number {
  return reduceFlash ? alpha * 0.35 : alpha
}

export function noise(seed: number, index: number): number {
  let value = Math.imul(seed ^ Math.imul(index + 1, 0x9e3779b1), 0x85ebca6b)
  value = Math.imul(value ^ (value >>> 13), 0xc2b2ae35)
  return ((value ^ (value >>> 16)) >>> 0) / 0x100000000
}

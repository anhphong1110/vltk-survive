import type { EffectPainter } from '../art/effects/painter.ts'
import type { Point } from '../art/point.ts'

export const WHOLE_IMAGE = '__BASE'

export const LAYER_ORDER = [
  'backdrop',
  'props',
  'playerFields',
  'groundEffects',
  'groundGlow',
  'airUnderWarnings',
  'airGlowUnderWarnings',
  'hostileFields',
  'telegraphs',
  'pickups',
  'shadows',
  'figures',
  'projectiles',
  'air',
  'airGlow',
  'hostileShots',
  'weather',
  'status',
] as const

export type LayerName = (typeof LAYER_ORDER)[number]

export interface Painter extends EffectPainter {
  polygon(points: readonly Point[], color: number, alpha: number): void
  outline(points: readonly Point[], width: number, color: number, alpha: number): void
}

export type BattleLayers = Readonly<Record<LayerName, Painter>>

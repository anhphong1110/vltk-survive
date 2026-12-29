import type { EffectPainter, SpriteOptions } from '../effects/painter.ts'
import type { Point } from '../point.ts'
import type { HeroArt } from './heroArt.ts'
import type { Dir } from './motion.ts'
import type { Motion } from './types.ts'

export type Tier = 0 | 1 | 2 | 3
export type Pose = { aim: Dir; step: Dir | null; motion: Motion; seconds: number; tier: Tier }

export interface HeroRect {
  x: number
  y: number
  w: number
  h: number
  hip: Point
}

export interface HeroCell extends HeroRect {
  sheet: string
  order?: number
  tip?: Point
  steps?: readonly HeroRect[]
}

export type HeroFrames = Readonly<Record<string, HeroCell>>

export const HIP_ABOVE_FEET = 48
export const HERO_HEIGHT_SU = HIP_ABOVE_FEET * 2

export const isRunning = (motion: Motion): boolean => motion === 'run' || motion === 'runCast'

export function legsKey({ motion, step }: Pose, index: number): string {
  if (!isRunning(motion)) return `${motion}/${index}`
  return step === null ? 'idle/0' : `${step}/${index}`
}

export function paintHero(painter: EffectPainter, art: HeroArt, pose: Pose, feet: Point, options: SpriteOptions = {}): void {
  const hipY = feet.y - art.hipAboveFeet
  for (const { key, sheet, originX, originY, scale } of art.parts(pose)) {
    painter.sprite(sheet, key, feet.x, hipY, { ...options, originX, originY, scale })
  }
}

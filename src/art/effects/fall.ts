import { BAKE_SCALE } from '../figures/bake'
import { flashAlpha, type EffectPainter } from './painter'

export interface Fall {
  key: string
  x: number
  y: number
  originY: number
  flip: boolean
  tall: number
  color: number
  age: number
}

export const FALL_LIFE = 0.4

const TIP = 1.35
const FLASH_LIFE = 0.14

export function drawFall(painter: EffectPainter, fall: Fall, reduceFlash: boolean, lean = false): void {
  const { key, x, y, originY, flip, tall, color, age } = fall
  const tipped = Math.min(age / FALL_LIFE, 1) ** 2
  painter.sprite(key, 'run-front/0', x, y, {
    originY,
    flip,
    scale: 1 / BAKE_SCALE,
    angle: (flip ? TIP : -TIP) * tipped,
    alpha: 1 - tipped,
  })
  if (lean || age >= FLASH_LIFE) return
  painter.draw('glow', x, y - tall / 2, tall, tall, color, flashAlpha(0.7 * (1 - age / FLASH_LIFE), reduceFlash))
}

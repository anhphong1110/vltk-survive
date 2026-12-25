import type { Pen } from '../../pen'
import { drawHumanoid, type Hand, type Outfit } from '../humanoid'
import { poseOf, type Pose } from '../pose'
import { feetBelow, parseFrame, type FoeFigure } from '../types'

export const RUN_FRAMES = 6

export const FOE_SKIN = { base: '#cf9d76', dark: '#96684a' }
export const FOE_HAIR = { base: '#1c1a1c', light: '#4a4450' }
export const FOE_TROUSERS = '#302a2c'
export const FOE_BOOTS = '#1f1a1a'
export const GRIP = '#6b4426'

export interface HumanoidFoe {
  radius: number
  width: number
  height: number
  feetY: number
  tall: number
  scale: { x: number; y: number }
  hold(swing: number): Partial<Pose>
  outfit(accent: string): Outfit
}

export function humanoidFoe({ radius, width, height, feetY, tall, scale, hold, outfit }: HumanoidFoe): FoeFigure {
  return {
    width,
    height,
    feetY,
    tall,
    originY: (feetY - feetBelow(radius)) / height,
    facings: ['front'],
    motions: ['run'],
    frames: { run: RUN_FRAMES },
    paint(pen, frame, { accent }) {
      const { motion, index } = parseFrame(frame)
      const swing = Math.sin((index / RUN_FRAMES) * Math.PI * 2)
      pen.save()
      pen.translate(width / 2, feetY)
      pen.scale(scale.x, scale.y)
      drawHumanoid(pen, { ...poseOf(motion, index, RUN_FRAMES), ...hold(swing) }, 'front', outfit(accent))
      pen.restore()
    },
  }
}

export function inHand(pen: Pen, { x, y }: Hand, degrees: number, weapon: () => void): void {
  pen.save()
  pen.translate(x, y)
  pen.rotate((degrees * Math.PI) / 180)
  weapon()
  pen.restore()
}

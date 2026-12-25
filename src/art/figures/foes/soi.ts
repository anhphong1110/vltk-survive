import { ENEMIES } from '../../../data/enemies'
import { feetBelow, parseFrame, type FoeFigure } from '../types'
import { drawWolf, type WolfCoat } from '../wolfBody'
import { RUN_FRAMES } from './humanoidFoe'

const FRAME = { width: 48, height: 36, feetY: 31 }

const coatOf = (accent: string): WolfCoat => ({
  fur: { base: '#8a8078', dark: '#5d5450', light: '#b3a89c' },
  paw: '#453b39',
  belly: '#cfc4b2',
  eye: '#ffd45e',
  collar: accent,
})

export const SOI: FoeFigure = {
  width: FRAME.width,
  height: FRAME.height,
  feetY: FRAME.feetY,
  tall: 29,
  originY: (FRAME.feetY - feetBelow(ENEMIES.soi.radius)) / FRAME.height,
  facings: ['front'],
  motions: ['run'],
  frames: { run: RUN_FRAMES },
  paint(pen, frame, { accent }) {
    const { index } = parseFrame(frame)
    pen.save()
    pen.translate(FRAME.width / 2, FRAME.feetY)
    pen.scale(0.9, 1)
    drawWolf(pen, (index / RUN_FRAMES) * Math.PI * 2, coatOf(accent))
    pen.restore()
  },
}

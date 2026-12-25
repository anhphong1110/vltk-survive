import type { Point } from '../../sim/arena'
import { CASTS, EFFECT_SHEET } from '../load'

export interface SpellSprite {
  key: string
  frame: number
  at: Point
  width: number
  height: number
  angle: number
}

export type Spell = 'lienLoi' | 'thienKiep'
export type Motif = 'talisman' | 'drum' | 'leaf' | 'dust' | 'spark' | 'shield' | 'wave' | 'charge'

const ROW: Record<Spell, number> = { lienLoi: 0, thienKiep: 3 }
const BEAT = { start: 0, bolt: 1, impact: 2 }
const MOTIF_FRAMES: Record<Motif, number> = {
  talisman: 0, drum: 1, leaf: 2, dust: 3, spark: 4, shield: 5, wave: 6, charge: 7,
}

const BEAT_SIZE = 46
const CHAIN_THICKNESS = 44
const SKY_WIDTH = 72
const SKY_HEIGHT = 190

const square = (key: string, frame: number, at: Point, size: number): SpellSprite =>
  ({ key, frame, at, width: size, height: size, angle: 0 })

export const startBeat = (spell: Spell, at: Point) => square(CASTS, ROW[spell] + BEAT.start, at, BEAT_SIZE)

export const impactBeat = (spell: Spell, at: Point) => square(CASTS, ROW[spell] + BEAT.impact, at, BEAT_SIZE)

export const motif = (name: Motif, at: Point, size: number) => square(EFFECT_SHEET, MOTIF_FRAMES[name], at, size)

export function chainBolt(from: Point, to: Point): SpellSprite {
  const dx = to.x - from.x
  const dy = to.y - from.y
  return {
    key: CASTS,
    frame: ROW.lienLoi + BEAT.bolt,
    at: { x: from.x + dx / 2, y: from.y + dy / 2 },
    width: Math.hypot(dx, dy),
    height: CHAIN_THICKNESS,
    angle: Math.atan2(dy, dx),
  }
}

export const skyBoltOnto = ({ x, y }: Point): SpellSprite => ({
  key: CASTS,
  frame: ROW.thienKiep + BEAT.bolt,
  at: { x, y: y - SKY_HEIGHT / 2 },
  width: SKY_WIDTH,
  height: SKY_HEIGHT,
  angle: 0,
})

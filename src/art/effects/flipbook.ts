import { EFFECT_SHEET } from '../sheets'

export interface Flipbook {
  key: string
  width: number
  height: number
  frames: number
  footX: number
  footY: number
  first: number
  soft: boolean
}

const book = (name: string, width: number, height: number, frames: number, extra: Partial<Flipbook> = {}): Flipbook =>
  ({ key: `con-lon/${name}.webp`, width, height, frames, footX: 0.5, footY: 0.5, first: 0, soft: false, ...extra })

export const BOOKS = {
  cast: book('cast', 256, 256, 10),
  bolt: book('bolt', 512, 128, 6),
  burst: book('burst', 192, 192, 8),
  pillar: book('pillar', 160, 480, 8, { footY: 440 / 480 }),
  slant: book('slant', 144, 320, 6, { footX: 96 / 144, footY: 280 / 320 }),
  clap: book('clap', 256, 256, 14, { footY: 178 / 256, soft: true }),
  scorch: book('scorch', 192, 128, 4, { soft: true }),
  array: book('array', 384, 288, 12, { soft: true }),
  arrayJade: book('arrayJade', 384, 288, 12, { soft: true }),
  ward: book('ward', 256, 256, 14, { footY: 186 / 256 }),
  judgement: book('judgement', 320, 416, 14, { footY: 332 / 416 }),
  chaos: book('chaos', 256, 256, 12, { soft: true }),
  bind: book('bind', 256, 256, 12, { soft: true }),
  talisman: book('talisman', 128, 176, 12, { soft: true }),
  vortex: book('vortex', 256, 256, 14, { footY: 205 / 256 }),
  funnel: book('funnel', 256, 320, 12, { footY: 262 / 320 }),
  orb: book('orb', 192, 192, 12),
  gale: book('gale', 160, 192, 10, { footY: 164 / 192 }),
  gust: book('gust', 384, 288, 12, { soft: true }),
  guardFront: book('guard', 224, 176, 12, { footY: 92 / 176, soft: true }),
  guardBack: book('guard', 224, 176, 12, { footY: 92 / 176, first: 12, soft: true }),
} as const satisfies Record<string, Flipbook>

const MOTIF_FRAMES = { drum: 1, shield: 5, charge: 7 }
const MOTIF_CELL = 256

export type Motif = keyof typeof MOTIF_FRAMES

export const motifBook = (name: Motif): Flipbook => ({
  key: EFFECT_SHEET, width: MOTIF_CELL, height: MOTIF_CELL, frames: 1, footX: 0.5, footY: 0.5, first: MOTIF_FRAMES[name], soft: false,
})

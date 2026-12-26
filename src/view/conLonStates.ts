import { BOOKS } from '../art/effects/flipbook'
import type { Figure } from '../art/figures/types'
import { VARIANT_TUNING } from '../data/variants'
import type { Field } from '../sim/fields'
import type { World } from '../sim/world'
import { chestOf } from './anchors'
import { arrayOf, TINTS } from './conLonSpells'
import { paintClip, sized, type Clip, type SpellLayers } from './clips'

const LASTING = Number.POSITIVE_INFINITY
const EXPIRING = 0.35
const RISING = 0.18
const MAX_MARKS = 24
const MARK_FRAMES = { first: 3, count: 3, fps: 12 }
const POSTS = 4

type FieldClips = (field: Field) => Clip[]

const presence = ({ age, remaining }: Field) => Math.min(1, age / RISING, remaining / EXPIRING)

const steady = (field: Field) => ({ at: { x: field.x, y: field.y }, life: LASTING, alpha: presence(field) })

const seal: FieldClips = (field) => [
  { ...arrayOf(BOOKS.arrayJade, field.radius), ...steady(field), fps: 9, layer: 'ground', glow: 0.2 },
]

const trap: FieldClips = (field) => {
  const ready = field.age >= VARIANT_TUNING.buaBay.armTime
  const { alpha, ...held } = steady(field)
  const strength = alpha * (ready ? 1 : 0.55)
  return [
    { ...sized(BOOKS.array, field.radius * 0.95), ...held, alpha: strength * 0.6, fps: 5, layer: 'ground', glow: 0, tint: 0xffb48a },
    { ...sized(BOOKS.talisman, 38), ...held, alpha: strength, fps: ready ? 10 : 4, layer: 'ground', glow: ready ? 0.35 : 0 },
  ]
}

const storm: FieldClips = (field) => {
  const held = steady(field)
  const spread = field.radius * 0.8
  const posts = Array.from({ length: POSTS }, (_, index): Clip => {
    const bearing = (index / POSTS) * Math.PI * 2 + Math.PI / 4
    return {
      ...sized({ ...BOOKS.ward, first: 6, frames: 4 }, 88),
      ...held,
      at: { x: field.x + Math.cos(bearing) * spread, y: field.y + Math.sin(bearing) * spread * 0.72 },
      fps: 9,
      glow: 0.25,
      extra: true,
    }
  })
  return [{ ...arrayOf(BOOKS.array, field.radius), ...held, fps: 16, layer: 'ground', glow: 0.25 }, ...posts]
}

const lockOn: FieldClips = ({ x, y, age, remaining }) => [
  { ...sized(BOOKS.cast, 84), at: { x, y }, life: Math.max(age + remaining, 0.01), glow: 0.6 },
]

const FIELD_CLIPS: Partial<Record<Field['kind'], FieldClips>> = { seal, trap, storm, bolt: lockOn }

export const fieldClips = (field: Field): Clip[] => FIELD_CLIPS[field.kind]?.(field) ?? []

export function drawConLonStates(layers: SpellLayers, world: World, figure: Figure, reduceFlash: boolean, lean: boolean): void {
  for (const field of world.fields) {
    for (const clip of fieldClips(field)) {
      if (!(lean && clip.extra)) paintClip(layers, clip, field.age, reduceFlash)
    }
  }
  drawMarks(layers, world, figure, reduceFlash)
  drawBrace(layers, world, reduceFlash)
}

function drawMarks(layers: SpellLayers, { enemies, time }: World, figure: Figure, reduceFlash: boolean): void {
  const { first, count, fps } = MARK_FRAMES
  const book = { ...BOOKS.burst, first, frames: count }
  const marked = enemies.filter(({ markTime }) => markTime > 0).slice(0, MAX_MARKS)
  for (const enemy of marked) {
    const size = 34 + enemy.radius * 1.4
    paintClip(layers, { ...sized(book, size), at: chestOf(enemy, figure), life: LASTING, fps, alpha: 0.8, glow: 0.3, tint: TINTS.azure }, time + enemy.id * 0.13, reduceFlash)
  }
}

function drawBrace(layers: SpellLayers, { hero, time }: World, reduceFlash: boolean): void {
  if (hero.braceTime <= 0) return
  const held = { at: { x: hero.x, y: hero.y - 12 }, life: LASTING, fps: 26, alpha: Math.min(1, hero.braceTime / EXPIRING), glow: 0.8 }
  paintClip(layers, { ...sized(BOOKS.guardBack, 104), ...held, layer: 'ground' }, time, reduceFlash)
  paintClip(layers, { ...sized(BOOKS.guardFront, 104), ...held }, time, reduceFlash)
}

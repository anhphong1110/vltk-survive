import type { Level3Effect } from '../../data/types'
import { TURN, circle, glow, glyphSize, isCrowded, orbiting, phase, rays, type EffectFrame } from './frame'
import type { Glyph } from './glyphs'
import { flashAlpha, type EffectPainter } from './painter'

interface Trait {
  glyph: Glyph
  count: number
  place: (radius: number, size: number, cycle: number) => number
  angle: (bearing: number) => number
  spin: number
}

const rim = (radius: number, size: number) => radius - size / 2
const outward = (bearing: number) => bearing
const upright = () => 0

const TRAITS: Record<Level3Effect, Trait> = {
  burn: { glyph: 'flame', count: 4, place: rim, angle: upright, spin: 1.2 },
  poison: { glyph: 'bubble', count: 5, place: (radius, size, cycle) => rim(radius, size) * (0.5 + 0.5 * cycle), angle: upright, spin: 0.4 },
  slow: { glyph: 'snowflake', count: 6, place: rim, angle: outward, spin: 0.3 },
  knockback: { glyph: 'chevron', count: 4, place: (radius, size, cycle) => rim(radius, size) * (0.6 + 0.4 * cycle), angle: outward, spin: 0 },
  leech: { glyph: 'drop', count: 3, place: (radius, size, cycle) => rim(radius, size) * (1 - 0.6 * cycle), angle: (bearing) => bearing + Math.PI, spin: 0.8 },
  pierce: { glyph: 'spike', count: 4, place: rim, angle: outward, spin: 2.4 },
}

const CYCLE = 0.5

export function drawTrait(painter: EffectPainter, frame: EffectFrame, reduceFlash: boolean): void {
  if (frame.level < 3) return
  const trait = TRAITS[frame.trait]
  const size = glyphSize(frame.radius)
  const distance = trait.place(frame.radius, size, phase(frame.age, CYCLE))
  const alpha = flashAlpha(0.95, reduceFlash)
  const count = isCrowded(frame) ? Math.ceil(trait.count / 2) : trait.count
  for (let index = 0; index < count; index++) {
    const bearing = frame.heading + frame.age * trait.spin + ((index + 0.5) / count) * TURN
    orbiting(painter, frame, trait.glyph, bearing, distance, size, alpha, trait.angle(bearing))
  }
}

const PULSE = 0.4

export function drawBurstLayer(painter: EffectPainter, frame: EffectFrame, reduceFlash: boolean): void {
  if (frame.level < 4) return
  const { x, y, radius, color, age } = frame
  const cycle = phase(age, PULSE)
  const fade = 1 - cycle
  glow(painter, x, y, radius * 2, color, 0.25 + 0.3 * fade, reduceFlash)
  circle(painter, 'ring', x, y, radius * (0.35 + 0.65 * cycle), color, flashAlpha(0.9 * fade, reduceFlash))
  rays(painter, frame, isCrowded(frame) ? 4 : 8, radius * 0.45, radius * 0.95, Math.max(2, radius * 0.06), frame.heading + 0.39, flashAlpha(0.35 + 0.5 * fade, reduceFlash))
}

export function drawLevelLayers(painter: EffectPainter, frame: EffectFrame, reduceFlash: boolean): void {
  drawTrait(painter, frame, reduceFlash)
  drawBurstLayer(painter, frame, reduceFlash)
}

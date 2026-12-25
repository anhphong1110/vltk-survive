import { VARIANT_TUNING } from '../../data/variants'
import type { Field } from '../../sim/fields'
import { BOLT } from '../palette'
import { TURN, circle, glow } from './frame'
import { flickerSeed, thunderArc } from './lightning'
import { flashAlpha, noise, type EffectPainter } from './painter'
import { drawSpark } from './sparks'

type FieldArt = (painter: EffectPainter, field: Field, reduceFlash: boolean) => void

const EXPIRING = 1.5
const STORM_ARCS = 6

function expiry({ remaining, age }: Field, reduceFlash: boolean): number {
  if (remaining >= EXPIRING) return 1
  const blink = !reduceFlash && Math.floor(age * 8) % 2 === 1
  return blink ? 0.45 : 0.8
}

const drawSeal: FieldArt = (painter, field, reduceFlash) => {
  const { x, y, radius, age } = field
  const alpha = (value: number) => flashAlpha(value * expiry(field, reduceFlash), reduceFlash)
  circle(painter, 'disc', x, y, radius, BOLT.glow, alpha(0.12))
  circle(painter, 'ring', x, y, radius, BOLT.mid, alpha(0.9))
  circle(painter, 'ring', x, y, radius * 0.7, BOLT.glow, alpha(0.5))
  for (let index = 0; index < 4; index++) {
    const bearing = (index / 4) * TURN + age * 0.8
    const left = x + Math.cos(bearing) * radius * 0.85
    const top = y + Math.sin(bearing) * radius * 0.85
    painter.draw('talisman', left, top, 14, 20, BOLT.core, alpha(0.9))
  }
}

const drawTrap: FieldArt = (painter, field, reduceFlash) => {
  const { x, y, radius, age } = field
  const ready = age >= VARIANT_TUNING.buaBay.armTime
  const strength = (ready ? 1 : 0.35) * expiry(field, reduceFlash)
  const alpha = (value: number) => flashAlpha(value * strength, reduceFlash)
  const pulse = ready ? 1 + 0.08 * Math.sin(age * 6) : 1
  circle(painter, 'ring', x, y, radius, BOLT.glow, alpha(0.35))
  circle(painter, 'ring', x, y, VARIANT_TUNING.buaBay.triggerRadius * pulse, BOLT.mid, alpha(0.9))
  glow(painter, x, y, 44, BOLT.glow, 0.6 * strength, reduceFlash)
  painter.draw('talisman', x, y, 18 * pulse, 26 * pulse, BOLT.core, strength)
}

const drawStorm: FieldArt = (painter, field, reduceFlash) => {
  const { x, y, radius, age, remaining } = field
  const fade = Math.min(1, remaining / 0.3)
  const alpha = (value: number) => flashAlpha(value * fade, reduceFlash)
  circle(painter, 'disc', x, y, radius, BOLT.glow, alpha(0.1))
  circle(painter, 'halo', x, y, radius, BOLT.glow, alpha(0.6))
  circle(painter, 'ring', x, y, radius, BOLT.mid, alpha(0.8))
  const seed = flickerSeed(Math.round(x + y), age, reduceFlash)
  for (let arc = 0; arc < STORM_ARCS; arc++) {
    const bearing = (arc / STORM_ARCS) * TURN + noise(seed, arc) * TURN * 0.2
    const inner = radius * noise(seed, arc + 10) * 0.4
    const from = { x: x + Math.cos(bearing) * inner, y: y + Math.sin(bearing) * inner }
    const to = { x: x + Math.cos(bearing + 0.5) * radius * 0.9, y: y + Math.sin(bearing + 0.5) * radius * 0.9 }
    thunderArc(painter, from, to, seed + arc, radius * 0.08, 1.3, alpha(0.8))
  }
}

const drawBoltMark: FieldArt = (painter, { x, y, remaining }, reduceFlash) => {
  const waiting = Math.min(1, remaining / VARIANT_TUNING.truyKich.delay)
  const alpha = flashAlpha(0.9, reduceFlash)
  circle(painter, 'ring', x, y, 10 + 22 * waiting, BOLT.mid, alpha)
  painter.draw('diamond', x, y - 34 - 14 * waiting, 16, 9, BOLT.core, alpha, Math.PI / 2)
}

const FIELD_ART: Record<Field['kind'], FieldArt> = {
  seal: drawSeal,
  trap: drawTrap,
  storm: drawStorm,
  bolt: drawBoltMark,
  spark: drawSpark,
}

export function drawField(painter: EffectPainter, field: Field, reduceFlash: boolean): void {
  FIELD_ART[field.kind](painter, field, reduceFlash)
}

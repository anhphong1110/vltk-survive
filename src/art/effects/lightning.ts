import type { Form } from '../../rules/form'
import type { Point, Rect } from '../../sim/arena'
import { BOLT } from '../palette'
import { thinned } from './density'
import { flashAlpha, noise, type EffectPainter } from './painter'
import { circles, column, within, type Circle } from './within'

export type { EffectPainter }

export interface Strike {
  from: Point
  points: Point[]
  form: Form
  age: number
  seed: number
  lean?: boolean
  particles?: number
  reach?: number
  lit?: readonly number[]
  missed?: boolean
}

export const STRIKE_LIFE = 0.45

interface Power {
  core: number
  glow: number
  forks: number
  sparks: number
  flash: number
  screen: number
  skyEvery: number
  strands: number
}

const POWER: Record<Form, Power> = {
  1: { core: 1.6, glow: 14, forks: 2, sparks: 8, flash: 40, screen: 0.1, skyEvery: 0, strands: 1 },
  2: { core: 2, glow: 17, forks: 3, sparks: 10, flash: 48, screen: 0.13, skyEvery: 0, strands: 1 },
  3: { core: 2.4, glow: 20, forks: 4, sparks: 13, flash: 56, screen: 0.17, skyEvery: 3, strands: 1 },
  4: { core: 2.8, glow: 24, forks: 5, sparks: 16, flash: 68, screen: 0.23, skyEvery: 2, strands: 2 },
}

const HOP_DELAY = 0.014
const FLICKER = 0.055
const BOLT_LIFE = 0.3
const SKY_HEIGHT = 230
const SCREEN_LIFE = 0.12

export function jaggedPath(from: Point, to: Point, seed: number, maxSpread = 22): Point[] {
  const length = Math.hypot(to.x - from.x, to.y - from.y)
  let path = [from, to]
  let spread = Math.min(length * 0.22, maxSpread)
  let draw = 0
  for (let split = 0; split < (length > 70 ? 4 : 3); split++) {
    const next = [path[0]]
    for (let index = 1; index < path.length; index++) {
      const start = path[index - 1]
      const end = path[index]
      const span = Math.hypot(end.x - start.x, end.y - start.y) || 1
      const bend = (noise(seed, draw++) - 0.5) * 2 * spread
      next.push({
        x: (start.x + end.x) / 2 - ((end.y - start.y) / span) * bend,
        y: (start.y + end.y) / 2 + ((end.x - start.x) / span) * bend,
      })
      next.push(end)
    }
    path = next
    spread *= 0.52
  }
  return path
}

function trimmed(power: Power): Power {
  return { ...power, forks: 0, sparks: Math.ceil(power.sparks / 4), skyEvery: 0, strands: 1 }
}

function powerOf({ form, lean, particles = 1 }: Strike): Power {
  const power = lean ? trimmed(POWER[form]) : POWER[form]
  return { ...power, forks: thinned(power.forks, particles), sparks: thinned(power.sparks, particles) }
}

export const flickerSeed = (seed: number, age: number, reduceFlash: boolean) =>
  reduceFlash ? seed : seed + Math.floor(age / FLICKER) * 7919

export function drawStrike(painter: EffectPainter, strike: Strike, view: Rect, reduceFlash: boolean): void {
  const power = powerOf(strike)
  const { reach, missed } = strike
  const skyEvery = missed ? 0 : power.skyEvery
  if (!missed) drawScreenFlash(painter, strike.age, power, view, reduceFlash)
  const around = (from: Point, ...others: Circle[]) =>
    reach === undefined ? painter : within(painter, circles([{ ...from, radius: reach }, ...others]))
  drawDischarge(around(strike.from), strike, power, reduceFlash)
  strike.points.forEach((point, index) => {
    const age = strike.age - index * HOP_DELAY
    if (age < 0) return
    const seed = strike.seed + index * 97
    const from = strike.points[index - 1] ?? strike.from
    const body = { ...point, radius: strike.lit?.[index] ?? 0 }
    const target = around(from, body)
    const above = reach === undefined ? painter : within(painter, column(point, body.radius))
    const returning = index > 0 && point.x === from.x && point.y === from.y
    if (returning) drawBolt(above, { x: point.x, y: point.y - SKY_HEIGHT / 2 }, point, age, seed + 23, power, reduceFlash)
    else drawBolt(target, from, point, age, seed, power, reduceFlash)
    if (skyEvery && index % skyEvery === 0) {
      const sky = { x: point.x + (noise(seed, 3) - 0.5) * 70, y: point.y - SKY_HEIGHT }
      drawBolt(above, sky, point, age, seed + 41, power, reduceFlash)
    }
    drawImpact(target, point, age, seed, power, reduceFlash)
  })
}

function drawScreenFlash(painter: EffectPainter, age: number, { screen }: Power, view: Rect, reduceFlash: boolean): void {
  if (age >= SCREEN_LIFE) return
  const alpha = flashAlpha(screen * (1 - age / SCREEN_LIFE), reduceFlash)
  painter.draw('square', view.x + view.w / 2, view.y + view.h / 2, view.w + 16, view.h + 16, BOLT.glow, alpha)
}

function drawDischarge(painter: EffectPainter, { from, age, seed }: Strike, power: Power, reduceFlash: boolean): void {
  if (age >= BOLT_LIFE) return
  const fade = 1 - age / BOLT_LIFE
  const flicker = reduceFlash ? seed : seed + Math.floor(age / FLICKER) * 131
  painter.draw('glow', from.x, from.y, power.flash, power.flash, BOLT.glow, flashAlpha(0.8 * fade, reduceFlash))
  const arcs = power.forks && power.forks + 1
  for (let arc = 0; arc < arcs; arc++) {
    const angle = noise(flicker, arc) * Math.PI * 2
    const reach = 14 + noise(flicker, arc + 20) * power.glow
    const tip = { x: from.x + Math.cos(angle) * reach, y: from.y + Math.sin(angle) * reach * 0.7 }
    strokePath(painter, jaggedPath(from, tip, flicker + arc), 1, BOLT.mid, flashAlpha(fade, reduceFlash))
  }
}

function drawBolt(painter: EffectPainter, from: Point, to: Point, age: number, seed: number, power: Power, reduceFlash: boolean): void {
  if (age >= BOLT_LIFE) return
  const fade = 1 - (age / BOLT_LIFE) ** 2
  const dimmed = flashAlpha(fade, reduceFlash)
  const frame = flickerSeed(seed, age, reduceFlash)
  for (let strand = 0; strand < power.strands; strand++) {
    const path = jaggedPath(from, to, frame + strand * 613)
    const weight = strand === 0 ? 1 : 0.55
    strokeBolt(painter, path, power.core * weight, power.glow * weight, dimmed, strand === 0 ? fade : dimmed, weight)
    if (strand === 0) drawForks(painter, path, frame, power, dimmed)
  }
}

export function strokeBolt(
  painter: EffectPainter,
  path: Point[],
  core: number,
  glowWidth: number,
  alpha: number,
  coreAlpha = alpha,
  glowWeight = 1,
): void {
  for (let index = 1; index < path.length; index += 2) {
    strokeGlow(painter, path[index - 1], path[Math.min(index + 1, path.length - 1)], glowWidth, 0.6 * alpha * glowWeight)
  }
  strokePath(painter, path, core * 2, BOLT.mid, 0.9 * alpha)
  strokePath(painter, path, core, BOLT.core, coreAlpha)
}

export function thunderArc(
  painter: EffectPainter,
  from: Point,
  to: Point,
  seed: number,
  bend: number,
  width: number,
  alpha: number,
): void {
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1
  const kink = (share: number, side: number, index: number) => {
    const offset = side * bend * (0.4 + 0.6 * noise(seed, index))
    return {
      x: from.x + (to.x - from.x) * share - ((to.y - from.y) / length) * offset,
      y: from.y + (to.y - from.y) * share + ((to.x - from.x) / length) * offset,
    }
  }
  const path = [from, kink(0.33, 1, 0), kink(0.66, -1, 1), to]
  strokeGlow(painter, from, to, width * 6, 0.6 * alpha)
  strokePath(painter, path, width * 2, BOLT.mid, 0.9 * alpha)
  strokePath(painter, path, width, BOLT.core, alpha)
}

function drawForks(painter: EffectPainter, path: Point[], seed: number, power: Power, fade: number): void {
  for (let fork = 0; fork < power.forks; fork++) {
    const at = 1 + Math.floor(noise(seed, fork + 50) * (path.length - 2))
    const root = path[at]
    const heading = Math.atan2(path[at + 1].y - root.y, path[at + 1].x - root.x)
    const angle = heading + (noise(seed, fork + 60) < 0.5 ? -1 : 1) * (0.6 + noise(seed, fork + 70) * 0.8)
    const reach = 10 + noise(seed, fork + 80) * power.glow * 1.4
    const tip = { x: root.x + Math.cos(angle) * reach, y: root.y + Math.sin(angle) * reach }
    const branch = jaggedPath(root, tip, seed + fork * 31)
    strokePath(painter, branch, power.core * 1.4, BOLT.glow, 0.6 * fade)
    strokePath(painter, branch, power.core * 0.6, BOLT.core, 0.85 * fade)
  }
}

function strokePath(painter: EffectPainter, path: Point[], width: number, color: number, alpha: number): void {
  for (let index = 1; index < path.length; index++) painter.line(path[index - 1], path[index], width, color, alpha)
}

function strokeGlow(painter: EffectPainter, from: Point, to: Point, width: number, alpha: number): void {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const length = Math.hypot(dx, dy) + width * 0.3
  painter.draw('soft', from.x + dx / 2, from.y + dy / 2, length, width, BOLT.glow, alpha, Math.atan2(dy, dx))
}

function drawImpact(painter: EffectPainter, point: Point, age: number, seed: number, power: Power, reduceFlash: boolean): void {
  if (age >= STRIKE_LIFE) return
  const progress = age / STRIKE_LIFE
  const fade = 1 - progress
  const size = power.flash * (0.8 + progress * 0.5)
  painter.draw('glow', point.x, point.y + 8, size * 1.5, size * 0.7, BOLT.glow, flashAlpha(0.55 * fade, reduceFlash))
  painter.draw('glow', point.x, point.y, size, size, BOLT.glow, flashAlpha(0.9 * fade * fade, reduceFlash))
  painter.draw('glow', point.x, point.y, size * 0.45, size * 0.45, BOLT.core, flashAlpha(fade * fade, reduceFlash))
  if (progress < 0.4) drawStar(painter, point, seed, power.flash * (0.5 + progress), flashAlpha(1 - progress / 0.4, reduceFlash))
  drawSparks(painter, point, age, seed, power.sparks, fade, flashAlpha(fade, reduceFlash))
}

function drawStar(painter: EffectPainter, { x, y }: Point, seed: number, reach: number, alpha: number): void {
  const turn = noise(seed, 9) * Math.PI
  for (let ray = 0; ray < 4; ray++) {
    const angle = turn + (ray / 4) * Math.PI
    painter.draw('diamond', x, y, reach * (ray % 2 === 0 ? 1.3 : 0.8), 4, BOLT.core, alpha, angle)
  }
}

function drawSparks(painter: EffectPainter, point: Point, age: number, seed: number, count: number, fade: number, alpha: number): void {
  for (let spark = 0; spark < count; spark++) {
    const angle = noise(seed, spark + 100) * Math.PI * 2
    const speed = 45 + noise(seed, spark + 200) * 130
    const vx = Math.cos(angle) * speed
    const vy = Math.sin(angle) * speed * 0.7 - 60
    const x = point.x + vx * age
    const y = point.y + vy * age + 210 * age * age
    const heading = Math.atan2(vy + 420 * age, vx)
    painter.draw('diamond', x, y, 3 + 7 * fade, 2.5, spark % 3 === 0 ? BOLT.core : BOLT.mid, alpha, heading)
  }
}

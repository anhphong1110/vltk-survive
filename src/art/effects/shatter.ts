import { flashAlpha, noise, type EffectPainter } from './painter'

export interface Shatter {
  key: string
  shards: number
  x: number
  y: number
  color: number
  age: number
  seed: number
  scale: number
}

export const SHATTER_LIFE = 1.6

const PIECES = 9
const LEAN_PIECES = 4
const FLIGHT = 0.34
const FADE_AFTER = 1.1
const FLASH_LIFE = 0.14
const WISP_LIFE = 0.7

export const shardKey = (enemy: string, index: number) => `${enemy}-shard-${index}`

export function drawShatter(painter: EffectPainter, shatter: Shatter, reduceFlash: boolean, lean = false): void {
  drawShards(painter, shatter, lean ? LEAN_PIECES : PIECES)
  if (!lean) drawDust(painter, shatter)
  drawBurst(painter, shatter, reduceFlash, lean)
}

function drawShards(painter: EffectPainter, { key, shards, x, y, age, seed, scale }: Shatter, pieces: number): void {
  const alpha = age < FADE_AFTER ? 1 : Math.max(0, 1 - (age - FADE_AFTER) / (SHATTER_LIFE - FADE_AFTER))
  const flight = Math.min(age / FLIGHT, 1)
  for (let piece = 0; piece < pieces; piece++) {
    const angle = (piece / pieces + noise(seed, piece) * 0.1) * Math.PI * 2
    const reach = (8 + noise(seed, piece + 20) * 20) * scale
    const height = (8 + noise(seed, piece + 40) * 18) * scale
    const spin = (noise(seed, piece + 60) - 0.5) * 9
    const drift = 1 - (1 - flight) ** 2
    const hop = 4 * flight * (1 - flight) * height + (1 - flight) * 9
    painter.sprite(shardKey(key, piece % shards), '__BASE', x + Math.cos(angle) * reach * drift, y + 6 + Math.sin(angle) * reach * 0.55 * drift - hop, {
      alpha,
      angle: spin * flight,
    })
  }
}

function drawDust(painter: EffectPainter, { x, y, age, seed, scale }: Shatter): void {
  if (age >= 0.4) return
  const progress = age / 0.4
  for (let puff = 0; puff < 5; puff++) {
    const angle = (puff / 5) * Math.PI * 2 + noise(seed, puff + 80)
    const reach = (6 + progress * 14) * scale
    painter.draw('disc', x + Math.cos(angle) * reach, y + 7 + Math.sin(angle) * reach * 0.4, (7 + progress * 8) * scale, (5 + progress * 5) * scale, 0x8a7660, 0.4 * (1 - progress))
  }
}

function drawBurst(painter: EffectPainter, { x, y, color, age, seed, scale }: Shatter, reduceFlash: boolean, lean: boolean): void {
  if (age < FLASH_LIFE) {
    const fade = 1 - age / FLASH_LIFE
    painter.draw('glow', x, y - 2, 46 * scale, 46 * scale, color, flashAlpha(0.9 * fade, reduceFlash))
    for (let crack = 0; crack < (lean ? 0 : 6); crack++) {
      const angle = (crack / 6) * Math.PI * 2 + noise(seed, crack + 90)
      painter.draw('diamond', x, y - 2, (26 + age * 120) * scale, 2.5, 0xfff4dc, flashAlpha(fade, reduceFlash), angle)
    }
  }
  if (age >= WISP_LIFE) return
  const rise = age / WISP_LIFE
  const sway = Math.sin(age * 14 + seed) * 4
  painter.draw('glow', x + sway, y - 6 - rise * 24, 14 * (1 - rise * 0.6), 18 * (1 - rise * 0.6), color, flashAlpha(0.85 * (1 - rise), reduceFlash))
}

import type { Rng } from '../../rules/rng'
import { between, block, stone, type StoneColors } from './brush'
import { dot, ellipse, type Raster } from './raster'

const ROCK: StoneColors = { shadow: 0x151b26, edge: 0x1c222c, body: 0x333c4a, light: 0x465162, cap: 0x74859c }
const NEEDLES = { edge: 0x0e1a1e, shade: 0x152a2c, body: 0x1e3836, light: 0x2a4942 }
const SNOW = { shade: 0x4e5f78, body: 0x6a7d96, light: 0x8698ae }

export function snowRock(raster: Raster, rng: Rng, x: number, y: number, rx: number): void {
  stone(raster, rng, x, y, rx, true, ROCK)
  ellipse(raster, x - rx * 0.1, y - rx * 0.45, rx * 0.8, rx * 0.28, SNOW.shade)
  ellipse(raster, x - rx * 0.2, y - rx * 0.55, rx * 0.6, rx * 0.18, SNOW.body)
  ellipse(raster, x + 1, y + rx * 0.62, rx * 1.1, 2.5, SNOW.shade, 0.8)
}

export function pine(raster: Raster, rng: Rng, x: number, base: number, height: number): void {
  ellipse(raster, x + 6, base + 1, height * 0.26, 4, 0x151b26, 0.55)
  block(raster, x - 2, base - 8, 5, 9, 0x241c1c)
  const tiers = Math.max(3, Math.round(height / 14))
  const rise = (height - 8) / tiers
  for (let tier = 0; tier < tiers; tier++) {
    const bottom = base - 6 - tier * rise
    const reach = height * 0.3 * (1 - tier / (tiers + 1))
    const depth = Math.round(rise * 1.7)
    for (let up = 0; up < depth; up++) {
      const half = Math.round(reach * (1 - up / depth) + between(rng, -1.5, 1.5))
      for (let across = -half; across <= half; across++) {
        const rim = up === 0 || Math.abs(across) === half
        const color = rim ? NEEDLES.edge : across < -half / 3 ? NEEDLES.light : across > half / 3 ? NEEDLES.shade : NEEDLES.body
        if (up > 1 || (across + half) % 4 !== 0) dot(raster, x + across, bottom - up, color)
      }
      if (up > 1 && up < depth - 1) {
        block(raster, x - half, bottom - up - 1, 3, 1, SNOW.body, 0.85)
        if (rng.next() < 0.5) dot(raster, x + half - 1, bottom - up, SNOW.shade)
      }
    }
    for (let across = -reach + 3; across < reach - 2; across += 4) {
      if (rng.next() < 0.45) block(raster, x + across, bottom - between(rng, 3, 6), 3, 2, SNOW.shade, 0.9)
    }
  }
  block(raster, x - 1, base - height - 4, 2, 5, SNOW.body)
}

export function bareShrub(raster: Raster, rng: Rng, x: number, y: number): void {
  ellipse(raster, x + 1, y + 1, 8, 2.5, SNOW.shade, 0.7)
  for (let twig = 0; twig < 6; twig++) {
    const angle = -Math.PI / 2 + between(rng, -1.1, 1.1)
    const length = between(rng, 7, 15)
    for (let step = 0; step < length; step++) dot(raster, x + Math.cos(angle) * step, y + Math.sin(angle) * step, 0x241f24)
    dot(raster, x + Math.cos(angle) * length, y + Math.sin(angle) * length, SNOW.light)
  }
}

function icicles(raster: Raster, rng: Rng, x: number, y: number): void {
  for (let spike = 0; spike < 4; spike++) {
    const length = between(rng, 4, 11)
    block(raster, x + spike * 3, y, 2, length * 0.55, 0x46637c)
    block(raster, x + spike * 3, y + length * 0.55, 1, length * 0.45, 0x6f91a8)
  }
}

function ledge(raster: Raster, rng: Rng, x: number, y: number): void {
  const reach = between(rng, 14, 34)
  ellipse(raster, x + 2, y + 4, reach, 4, ROCK.shadow, 0.6)
  ellipse(raster, x, y, reach, 4, SNOW.shade)
  ellipse(raster, x - 3, y - 2, reach * 0.75, 2, SNOW.body)
  if (rng.next() < 0.6) icicles(raster, rng, x - 6, y + 3)
}

export function cliff(raster: Raster, rng: Rng): void {
  const { width } = raster
  let crest = 16
  let slope = 1
  let face = 0
  for (let x = 0; x < width; x++) {
    if (x % 23 === 0) slope = between(rng, -0.9, 0.9)
    if (x % 17 === 0) face = rng.int(3)
    crest = Math.min(24, Math.max(3, crest + slope))
    const foot = 52 + Math.sin(x / 47) * 6 + between(rng, -1, 1)
    block(raster, x, 0, 1, crest, 0x151d2e)
    block(raster, x, crest, 1, foot - crest, [0x262f3d, 0x2e3847, 0x384354][face])
    block(raster, x, crest, 1, 3 + face, SNOW.body)
    dot(raster, x, crest, SNOW.light)
    if (x % 17 === 0) block(raster, x, crest + 6, 1, foot - crest - 6, ROCK.edge)
    block(raster, x, foot - 5, 1, 9, SNOW.shade)
    block(raster, x, foot - 5, 1, 2, SNOW.body)
    block(raster, x, foot + 4, 1, 5, 0x151b26, 0.3)
  }
  for (let x = 20; x < width; x += 62) ledge(raster, rng, x + between(rng, -20, 20), between(rng, 24, 40))
}

export function ridgeForest(raster: Raster, rng: Rng): void {
  for (let x = 24; x < raster.width; x += 74) {
    const at = x + between(rng, -22, 22)
    pine(raster, rng, at, between(rng, 52, 62), between(rng, 36, 54))
    if (rng.next() < 0.6) pine(raster, rng, at + 18, between(rng, 58, 66), between(rng, 26, 36))
    else snowRock(raster, rng, at + 30, 57, between(rng, 9, 15))
  }
}

export function sideForest(raster: Raster, rng: Rng): void {
  const { width, height } = raster
  for (const towards of [1, -1]) {
    const from = towards === 1 ? 0 : width
    for (let y = 150; y < height - 10; y += 88) {
      snowRock(raster, rng, from + towards * between(rng, 34, 46), y + 26, between(rng, 9, 15))
      pine(raster, rng, from + towards * between(rng, 6, 22), y + between(rng, -8, 8), between(rng, 56, 80))
      pine(raster, rng, from + towards * between(rng, 20, 30), y + 38, between(rng, 30, 46))
    }
  }
}

export function frontDrift(raster: Raster, rng: Rng): void {
  const { width, height } = raster
  for (let x = 30; x < width; x += 64) {
    const at = x + between(rng, -20, 20)
    const y = height - between(rng, 9, 17)
    if (rng.next() < 0.6) snowRock(raster, rng, at, y, between(rng, 8, 15))
    else bareShrub(raster, rng, at, y + 4)
    ellipse(raster, at + 26, height - 4, between(rng, 26, 42), 9, SNOW.shade)
    ellipse(raster, at + 22, height - 7, 20, 4, SNOW.body, 0.7)
  }
}

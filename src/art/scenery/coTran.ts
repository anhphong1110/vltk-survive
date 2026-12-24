import { createRng, type Rng } from '../../rules/rng'
import { leaf } from './bamboo'
import { between, block, scatter, shadeBorders, valueNoise } from './brush'
import { frontWall, sideWalls, street } from './coTranStreet'
import { createRaster, dot, ellipse, type Raster } from './raster'
import type { SceneryArt } from './types'

const SLABS = [0x262423, 0x2b2826, 0x2f2b28, 0x282729]
const MORTAR = 0x161413
const BEVEL = 0x3a3631
const MOSS = 0x26301f
const COURSE = 22

function slab(raster: Raster, rng: Rng, left: number, top: number, width: number): void {
  const tone = rng.pick(SLABS)
  block(raster, left, top, width, COURSE, tone)
  block(raster, left + 1, top + 1, width - 2, 1, BEVEL, 0.55)
  block(raster, left + 1, top + 2, 1, COURSE - 3, BEVEL, 0.35)
  block(raster, left, top, width, 1, MORTAR)
  block(raster, left, top, 1, COURSE, MORTAR)
  if (rng.next() < 0.3) {
    const x = rng.next() < 0.5 ? left + 1 : left + width - 2
    ellipse(raster, x, top + (rng.next() < 0.5 ? 1 : COURSE - 1), 2 + rng.int(2), 2, MORTAR, 0.8)
  }
}

function paintPaving(raster: Raster, rng: Rng): void {
  const { width, height } = raster
  for (let top = 0; top < height; top += COURSE) {
    for (let left = -rng.int(30); left < width; ) {
      const span = 30 + rng.int(20)
      slab(raster, rng, left, top, span)
      left += span
    }
  }
  const damp = valueNoise(rng, width, height, 80)
  const grain = valueNoise(rng, width, height, 3)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const speck = grain(x, y)
      if (speck > 0.62) dot(raster, x, y, BEVEL, (speck - 0.62) * 0.9)
      else if (speck < 0.34) dot(raster, x, y, MORTAR, (0.34 - speck) * 1.3)
      const wet = damp(x, y)
      const joint = y % COURSE < 3 || speck > 0.7
      if (wet > 0.64 && joint) dot(raster, x, y, MOSS, Math.min(0.85, (wet - 0.64) * 6))
      if (wet < 0.36) dot(raster, x, y, 0x10131a, Math.min(0.3, (0.36 - wet) * 2))
    }
  }
}

function ring(raster: Raster, cx: number, cy: number, rx: number, color: number, alpha: number): void {
  const ry = rx * 0.62
  for (let step = 0; step < rx * 7; step++) {
    const angle = (step / (rx * 7)) * Math.PI * 2
    const x = cx + Math.cos(angle) * rx
    const y = cy + Math.sin(angle) * ry
    block(raster, x, y, 2, 2, color, alpha)
    dot(raster, x, y - 1, MORTAR, alpha)
  }
}

function paintCourtyard(raster: Raster, rng: Rng): void {
  const cx = raster.width / 2
  const cy = raster.height * 0.56
  ellipse(raster, cx, cy, 128, 79, 0x302b28, 0.55)
  ring(raster, cx, cy, 128, BEVEL, 0.75)
  ring(raster, cx, cy, 116, BEVEL, 0.55)
  ring(raster, cx, cy, 44, BEVEL, 0.65)
  for (let side = 0; side < 8; side++) {
    const angle = (side / 8) * Math.PI * 2
    const x = cx + Math.cos(angle) * 80
    const y = cy + Math.sin(angle) * 80 * 0.62
    for (let line = -1; line <= 1; line++) {
      const broken = rng.next() < 0.5
      block(raster, x - 9, y + line * 5, broken ? 7 : 19, 2, 0x453b2e, 0.8)
      if (broken) block(raster, x + 3, y + line * 5, 7, 2, 0x453b2e, 0.8)
    }
  }
}

function crack(raster: Raster, rng: Rng, x: number, y: number): void {
  let angle = between(rng, 0, Math.PI * 2)
  let px = x
  let py = y
  for (let step = between(rng, 10, 28); step > 0; step--) {
    angle += between(rng, -0.5, 0.5)
    px += Math.cos(angle)
    py += Math.sin(angle) * 0.6
    dot(raster, px, py, MORTAR, 0.8)
    dot(raster, px, py + 1, BEVEL, 0.35)
  }
}

function puddle(raster: Raster, rng: Rng, x: number, y: number): void {
  const rx = between(rng, 14, 28)
  for (let part = 0; part < 3; part++) {
    ellipse(raster, x + between(rng, -rx, rx) * 0.5, y + between(rng, -4, 4), rx * 0.7, rx * 0.24, 0x131a24, 0.6)
  }
  block(raster, x - rx * 0.4, y - 2, rx * 0.5, 1, 0x3f4a5a, 0.8)
  block(raster, x + rx * 0.1, y + 2, rx * 0.3, 1, 0x6a4a2c, 0.8)
}

function paintLitter(raster: Raster, rng: Rng): void {
  scatter(raster, rng, 14, (x, y) => puddle(raster, rng, x, y))
  scatter(raster, rng, 60, (x, y) => crack(raster, rng, x, y))
  scatter(raster, rng, 130, (x, y) => {
    const color = rng.pick([0x57343a, 0x4a2c33, 0x66414a, 0x4c4128])
    leaf(raster, x, y, between(rng, 0, Math.PI), between(rng, 3, 5), color, 0.9)
  })
  scatter(raster, rng, 90, (x, y) => leaf(raster, x, y, between(rng, -0.5, 0.5), between(rng, 4, 9), 0x4f4730, 0.55))
  scatter(raster, rng, 600, (x, y) => dot(raster, x, y, rng.pick([0x44403a, 0x100e0d, 0x38332c])))
}

export const CO_TRAN: SceneryArt = {
  paint(width, height) {
    const rng = createRng(2814)
    const raster = createRaster(width, height)
    paintPaving(raster, rng)
    paintCourtyard(raster, rng)
    paintLitter(raster, rng)
    street(raster, rng)
    sideWalls(raster, rng)
    frontWall(raster, rng)
    shadeBorders(raster, 0x0a0809)
    return raster
  },
}

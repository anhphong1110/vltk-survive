import { createRng, type Rng } from '../../rules/rng'
import { foliage, leaf, shoot, stalk, stump } from './bamboo'
import { between, scatter, shadeBorders, stone, valueNoise } from './brush'
import { createRaster, dot, ellipse, type Raster } from './raster'
import type { SceneryArt } from './types'

const SOIL = [0x1b1d17, 0x202219, 0x25271d]
const MOSS = [0x1a251b, 0x1f2d1f, 0x263624]
const FALLEN = [0x4a4428, 0x5a4a2a, 0x39442a, 0x3f3421]
const STONE = { shadow: 0x0c100e, edge: 0x1a2020, body: 0x343c3c, light: 0x48524f, cap: 0x33482a }

function paintGround(raster: Raster, rng: Rng): void {
  const { width, height } = raster
  const broad = valueNoise(rng, width, height, 90)
  const fine = valueNoise(rng, width, height, 17)
  const grain = valueNoise(rng, width, height, 3)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const tone = broad(x, y) * 0.65 + fine(x, y) * 0.35
      const ramp = tone > 0.52 ? MOSS : SOIL
      const detail = fine(x, y) * 0.5 + grain(x, y) * 0.5
      dot(raster, x, y, ramp[Math.min(2, Math.max(0, Math.floor((detail - 0.2) * 5)))])
    }
  }
}

function paintPath(raster: Raster, rng: Rng): void {
  for (let x = 24; x < raster.width; x += 30) {
    const y = raster.height * 0.56 + Math.sin(x / 130) * 70 + between(rng, -7, 7)
    const rx = between(rng, 8, 13)
    ellipse(raster, x, y + 2, rx + 1, rx * 0.55 + 1, 0x121611, 0.7)
    ellipse(raster, x, y, rx, rx * 0.55, 0x353a33)
    ellipse(raster, x + between(rng, -4, 4), y + between(rng, -2, 2), rx * 0.8, rx * 0.42, 0x2d322c)
    ellipse(raster, x - rx * 0.3, y - rx * 0.3, rx * 0.45, 1, 0x454b40)
    for (let speck = 0; speck < 14; speck++) {
      dot(raster, x + between(rng, -rx, rx), y + between(rng, -rx, rx) * 0.45, rng.pick([0x2b3d26, 0x1f241d, 0x41473c]))
    }
  }
}

function tuft(raster: Raster, rng: Rng, x: number, y: number): void {
  const color = rng.pick([0x2b4029, 0x34492b, 0x3d5230])
  for (let blade = -3; blade <= 3; blade += 1.5) {
    leaf(raster, x + blade, y, -Math.PI / 2 + blade * 0.17 + between(rng, -0.15, 0.15), between(rng, 4, 8), color)
  }
}

function paintLitter(raster: Raster, rng: Rng): void {
  scatter(raster, rng, 260, (x, y) => {
    const color = rng.pick(FALLEN)
    const angle = between(rng, 0, Math.PI * 2)
    for (let blade = 0; blade < 3; blade++) {
      leaf(raster, x + between(rng, -6, 6), y + between(rng, -4, 4), angle + blade * 0.7, between(rng, 5, 9), color, 0.85)
    }
  })
  scatter(raster, rng, 380, (x, y) => tuft(raster, rng, x, y))
  scatter(raster, rng, 700, (x, y) => dot(raster, x, y, rng.pick([0x3a4038, 0x444a3c, 0x10130f])))
  scatter(raster, rng, 26, (x, y) => stone(raster, rng, x, y, between(rng, 3, 6), false, STONE))
}

function paintEdges(raster: Raster, rng: Rng): void {
  const { width, height } = raster
  for (const x of [34, width - 30]) {
    for (let y = 130; y < height - 20; y += 96) {
      const towards = x < width / 2 ? 1 : -1
      stone(raster, rng, x + towards * between(rng, 10, 24), y + 40, between(rng, 10, 16), true, STONE)
      for (let index = 0; index < 3; index++) {
        stalk(raster, rng, x + between(rng, -24, 8) * towards, y + index * 14, between(rng, 50, 90))
      }
    }
  }
  for (let x = 6; x < width; x += 15) stalk(raster, rng, x + between(rng, -6, 6), between(rng, 26, 62), between(rng, 40, 80))
  for (let x = 0; x < width; x += 46) foliage(raster, rng, x + between(rng, -12, 12), between(rng, -4, 12), 8)
  for (let x = 20; x < width; x += 58) {
    const at = x + between(rng, -18, 18)
    const y = height - between(rng, 8, 20)
    if (rng.next() < 0.4) stone(raster, rng, at, y, between(rng, 9, 17), true, STONE)
    else if (rng.next() < 0.5) stump(raster, at, y - 6)
    else shoot(raster, rng, at, y)
    tuft(raster, rng, at + 14, y + 4)
    tuft(raster, rng, at - 12, y + 7)
  }
}

function paintClearing(raster: Raster, rng: Rng): void {
  for (let grove = 0; grove < 14; grove++) {
    const x = between(rng, 100, raster.width - 100)
    const y = between(rng, 100, raster.height - 60)
    if (grove % 2 === 0) {
      stone(raster, rng, x, y, between(rng, 7, 12), true, STONE)
      stone(raster, rng, x + 14, y + 5, between(rng, 3, 6), false, STONE)
    } else {
      shoot(raster, rng, x, y)
      shoot(raster, rng, x + 9, y + 4)
    }
    tuft(raster, rng, x - 12, y + 6)
  }
}

export const TRUC_LAM: SceneryArt = {
  paint(width, height) {
    const rng = createRng(1907)
    const raster = createRaster(width, height)
    paintGround(raster, rng)
    paintPath(raster, rng)
    paintLitter(raster, rng)
    paintClearing(raster, rng)
    paintEdges(raster, rng)
    shadeBorders(raster, 0x060a09)
    return raster
  },
}

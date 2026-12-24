import { createRng, type Rng } from '../../rules/rng'
import { leaf } from './bamboo'
import { between, scatter, shadeBorders, stone, valueNoise, type StoneColors } from './brush'
import { createRaster, dot, ellipse, type Raster } from './raster'
import type { SceneryArt } from './types'
import { cliff, frontDrift, ridgeForest, sideForest } from './tuyetSonPeaks'

const SNOWFIELD = [0x273042, 0x2b3547, 0x303a4d, 0x354052]
const PEBBLE: StoneColors = { shadow: 0x222c3b, edge: 0x252d3a, body: 0x343e4d, light: 0x444f61, cap: 0x62738a }

function paintSnow(raster: Raster, rng: Rng): void {
  const { width, height } = raster
  const broad = valueNoise(rng, width, height * 2, 110)
  const fine = valueNoise(rng, width, height, 26)
  const grain = valueNoise(rng, width, height, 3)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const tone = broad(x, y * 1.8) * 0.6 + fine(x, y) * 0.3 + grain(x, y) * 0.1
      dot(raster, x, y, SNOWFIELD[Math.min(3, Math.max(0, Math.floor((tone - 0.25) * 8)))])
      const speck = grain(x, y)
      if (speck > 0.72) dot(raster, x, y, 0x5a6b84, speck - 0.72)
    }
  }
}

function drift(raster: Raster, rng: Rng, x: number, y: number): void {
  const reach = between(rng, 24, 70)
  const bend = between(rng, 4, 11)
  for (let across = -reach; across <= reach; across++) {
    const share = across / reach
    const crest = y + share * share * bend
    const strength = 1 - share * share
    dot(raster, x + across, crest, 0x566880, strength * 0.8)
    dot(raster, x + across, crest + 1, 0x4a5a72, strength * 0.7)
    for (let down = 2; down < 7; down++) dot(raster, x + across, crest + down, 0x222c3d, strength * (0.55 - down * 0.07))
  }
}

function icePatch(raster: Raster, rng: Rng, x: number, y: number): void {
  const rx = between(rng, 24, 46)
  const parts = Array.from({ length: 4 }, () => ({ x: x + between(rng, -rx, rx) * 0.6, y: y + between(rng, -8, 8), rx: rx * between(rng, 0.45, 0.75) }))
  for (const part of parts) ellipse(raster, part.x, part.y, part.rx + 2, part.rx * 0.42 + 2, 0x4c6078, 0.6)
  for (const part of parts) ellipse(raster, part.x, part.y, part.rx, part.rx * 0.42, 0x243a52)
  for (let sheen = 0; sheen < 3; sheen++) {
    const left = x + between(rng, -rx, rx) * 0.6
    const top = y + between(rng, -6, 4)
    for (let step = 0; step < between(rng, 8, 16); step++) dot(raster, left + step, top - step * 0.4, 0x5b86a0, 0.6)
  }
  let px = x - rx * 0.5
  let py = y + between(rng, -4, 4)
  for (let step = 0; step < rx; step++) {
    px += 1
    py += between(rng, -0.8, 0.8)
    dot(raster, px, py, 0x6b93ab, 0.45)
  }
}

function paintFootprints(raster: Raster, rng: Rng): void {
  for (let x = 30, step = 0; x < raster.width - 20; x += 17, step++) {
    const y = raster.height * 0.6 + Math.sin(x / 150) * 60 + (step % 2 === 0 ? -5 : 5) + between(rng, -1, 1)
    ellipse(raster, x, y + 1, 5, 3, 0x546780, 0.7)
    ellipse(raster, x, y, 4, 2.5, 0x232d3e, 0.9)
  }
}

function deadGrass(raster: Raster, rng: Rng, x: number, y: number): void {
  const color = rng.pick([0x4d4638, 0x5a5140, 0x3c382f])
  ellipse(raster, x, y + 1, 5, 2, 0x222c3b, 0.6)
  for (let blade = -3; blade <= 3; blade += 1.5) {
    leaf(raster, x + blade, y, -Math.PI / 2 + blade * 0.2 + between(rng, -0.2, 0.2), between(rng, 4, 7), color)
  }
}

function paintClearing(raster: Raster, rng: Rng): void {
  scatter(raster, rng, 55, (x, y) => drift(raster, rng, x, y))
  for (let patch = 0; patch < 8; patch++) {
    const x = 160 + (patch % 4) * 215 + between(rng, -60, 60)
    const y = (patch < 4 ? 180 : 380) + between(rng, -45, 45)
    icePatch(raster, rng, x, y)
  }
  paintFootprints(raster, rng)
  scatter(raster, rng, 90, (x, y) => deadGrass(raster, rng, x, y))
  scatter(raster, rng, 30, (x, y) => stone(raster, rng, x, y, between(rng, 3, 7), rng.next() < 0.4, PEBBLE))
}

function paintSnowfall(raster: Raster, rng: Rng): void {
  scatter(raster, rng, 650, (x, y) => {
    const alpha = between(rng, 0.25, 0.6)
    dot(raster, x, y, 0x9fb0c6, alpha)
    if (rng.next() < 0.12) dot(raster, x + 1, y, 0x9fb0c6, alpha * 0.6)
  })
}

export const TUYET_SON: SceneryArt = {
  paint(width, height) {
    const rng = createRng(3620)
    const raster = createRaster(width, height)
    paintSnow(raster, rng)
    paintClearing(raster, rng)
    cliff(raster, rng)
    ridgeForest(raster, rng)
    sideForest(raster, rng)
    frontDrift(raster, rng)
    paintSnowfall(raster, rng)
    shadeBorders(raster, 0x0a0f1c)
    return raster
  },
}

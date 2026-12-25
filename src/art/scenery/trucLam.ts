import { createRng, type Rng } from '../../rules/rng'
import { oval, shape, stroke, type Pen } from '../pen'
import { between, clump, foliage, leaf } from './bamboo'
import type { SceneryArt } from './types'

const BASE = '#41362f'
const STONES = ['#54473d', '#5b4d42', '#4d4138']
const FALLEN = ['#5a4a2a', '#4a4428', '#3f4a2c']
const CRACK = '#3a302a'

const rectangle = (width: number, height: number) => `M0,0 L${width},0 L${width},${height} L0,${height} Z`

function veiled(pen: Pen, alpha: number, draw: () => void): void {
  pen.save()
  pen.globalAlpha = alpha
  draw()
  pen.restore()
}

function scatter(rng: Rng, count: number, width: number, height: number, draw: (x: number, y: number) => void): void {
  for (let index = 0; index < count; index++) draw(between(rng, 0, width), between(rng, 0, height))
}

function earth(pen: Pen, rng: Rng, width: number, height: number): void {
  shape(pen, rectangle(width, height), { fill: BASE, line: null })
  veiled(pen, 0.3, () =>
    scatter(rng, 90, width, height, (x, y) => {
      const reach = between(rng, 30, 90)
      oval(pen, x, y, reach, reach * 0.4, { fill: rng.pick(['#2c241f', '#33301f', '#362a24']), line: null })
    }),
  )
}

function flagstone(pen: Pen, rng: Rng, x: number, y: number): void {
  const rx = between(rng, 15, 23)
  const ry = rx * between(rng, 0.42, 0.52)
  oval(pen, x, y + 3, rx + 1, ry + 1, { fill: '#2a221d', line: null })
  oval(pen, x, y, rx, ry, { fill: rng.pick(STONES), line: CRACK, width: 1.5 })
  stroke(pen, `M${x - rx * 0.4},${y - ry * 0.3} L${x},${y + ry * 0.1} L${x + rx * 0.5},${y - ry * 0.2}`, CRACK, 1)
}

function path(pen: Pen, rng: Rng, width: number, height: number): void {
  for (let x = 10; x < width; x += 34) {
    const middle = height * 0.56 + Math.sin(x / 130) * 70
    flagstone(pen, rng, x + between(rng, -6, 6), middle + between(rng, -16, -6))
    flagstone(pen, rng, x + between(rng, 8, 22), middle + between(rng, 8, 18))
  }
}

function litter(pen: Pen, rng: Rng, width: number, height: number): void {
  scatter(rng, 260, width, height, (x, y) => {
    const color = rng.pick(FALLEN)
    const angle = between(rng, 0, Math.PI * 2)
    for (let blade = 0; blade < 3; blade++) leaf(pen, x, y, angle + blade * 0.8, between(rng, 6, 11), color)
  })
  scatter(rng, 300, width, height, (x, y) => {
    for (let blade = -1; blade <= 1; blade++) {
      stroke(pen, `M${x + blade * 2},${y} L${x + blade * 4},${y - between(rng, 4, 8)}`, rng.pick(['#3b4a2c', '#46552f']), 1.2)
    }
  })
  scatter(rng, 140, width, height, (x, y) => oval(pen, x, y, between(rng, 2, 4), between(rng, 1, 2), { fill: '#57504a', line: CRACK, width: 1 }))
}

function leafShadows(pen: Pen, rng: Rng, width: number, height: number): void {
  veiled(pen, 0.28, () =>
    scatter(rng, 46, width, height, (x, y) => {
      for (let blade = 0; blade < 14; blade++) {
        leaf(pen, x + between(rng, -30, 30), y + between(rng, -14, 14), between(rng, 0.2, Math.PI - 0.2), between(rng, 16, 30), '#141a10')
      }
    }),
  )
}

function edges(pen: Pen, rng: Rng, width: number, height: number): void {
  for (let x = 8; x < width; x += 44) clump(pen, rng, x + between(rng, -12, 12), between(rng, 30, 56), between(rng, 46, 70))
  for (let y = 130; y < height; y += 82) {
    clump(pen, rng, between(rng, 10, 30), y + between(rng, -10, 10), between(rng, 70, 110))
    clump(pen, rng, width - between(rng, 10, 30), y + between(rng, -10, 10), between(rng, 70, 110))
  }
  for (let x = 0; x < width; x += 40) foliage(pen, rng, x + between(rng, -12, 12), height - between(rng, 0, 10), 6)
  for (let x = 0; x < width; x += 52) foliage(pen, rng, x + between(rng, -12, 12), between(rng, -6, 10), 7)
}

function vignette(pen: Pen, width: number, height: number): void {
  const shade = pen.createRadialGradient(width / 2, height / 2, height * 0.35, width / 2, height / 2, width * 0.62)
  shade.addColorStop(0, '#0d0a0800')
  shade.addColorStop(1, '#0d0a08a0')
  shape(pen, rectangle(width, height), { fill: shade, line: null })
}

export const TRUC_LAM: SceneryArt = {
  paint(pen, width, height) {
    const rng = createRng(1907)
    earth(pen, rng, width, height)
    path(pen, rng, width, height)
    litter(pen, rng, width, height)
    leafShadows(pen, rng, width, height)
    edges(pen, rng, width, height)
    vignette(pen, width, height)
  },
}

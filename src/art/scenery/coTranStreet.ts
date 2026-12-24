import type { Rng } from '../../rules/rng'
import { between, block, glow } from './brush'
import { dot, ellipse, type Raster } from './raster'

const ROOF = { gap: 0x0e1116, shade: 0x1b222b, tile: 0x283240, light: 0x394656, ridge: 0x465364 }
const WOOD = { dark: 0x1c120e, body: 0x35201a, light: 0x4a2c20 }
const PLASTER = [0x45403a, 0x3d3b39, 0x4a4035]
const LANTERN = { shade: 0x5c1c18, body: 0x8a2f22, light: 0xb0552e, core: 0xd08a48, gold: 0x8a7038 }
const WARM = 0xc9823a

const EAVE = 34
const FOOT = 62

function eaveLift(column: number, width: number): number {
  const fromEnd = Math.min(column, width - 1 - column)
  return Math.round(Math.max(0, 18 - fromEnd) ** 2 / 36)
}

function roof(raster: Raster, left: number, width: number, top: number): void {
  for (let column = 0; column < width; column++) {
    const x = left + column
    const eave = top + EAVE - eaveLift(column, width)
    const groove = column % 8
    for (let y = top; y <= eave; y++) {
      const course = (y - top) % 9 === 0
      const color = course || groove === 0 ? ROOF.gap : groove < 3 ? ROOF.light : groove < 6 ? ROOF.tile : ROOF.shade
      dot(raster, x, y, color)
    }
    if (groove === 3) ellipse(raster, x, eave + 2, 3, 3, ROOF.light)
    if (groove === 3) dot(raster, x, eave + 2, ROOF.gap)
    block(raster, x, top - 4 - eaveLift(column, width), 1, 4, ROOF.shade)
    dot(raster, x, top - 4 - eaveLift(column, width), ROOF.ridge)
  }
}

function latticeWindow(raster: Raster, x: number, y: number): void {
  block(raster, x - 2, y - 2, 26, 22, WOOD.dark)
  block(raster, x, y, 22, 18, 0x6a4a26)
  glow(raster, x + 11, y + 9, 12, 10, WARM, 0.55)
  for (let bar = 0; bar <= 22; bar += 5) block(raster, x + bar, y, 1, 18, WOOD.dark)
  for (let bar = 0; bar <= 18; bar += 6) block(raster, x, y + bar, 22, 1, WOOD.dark)
}

function door(raster: Raster, x: number, y: number): void {
  block(raster, x - 3, y - 3, 34, 33, WOOD.dark)
  for (const leafLeft of [x, x + 15]) {
    block(raster, leafLeft, y, 13, 30, WOOD.body)
    block(raster, leafLeft, y, 1, 30, WOOD.light)
    block(raster, leafLeft + 6, y + 2, 1, 26, WOOD.dark)
  }
  for (const knob of [x + 10, x + 17]) block(raster, knob, y + 15, 2, 2, LANTERN.gold)
}

function signboard(raster: Raster, rng: Rng, x: number, y: number): void {
  block(raster, x, y, 40, 11, LANTERN.gold)
  block(raster, x + 1, y + 1, 38, 9, 0x17130f)
  for (let glyph = 0; glyph < 3; glyph++) {
    for (let stroke = 0; stroke < 7; stroke++) {
      const across = rng.int(6)
      const down = rng.int(5)
      block(raster, x + 7 + glyph * 10 + across, y + 3 + down, rng.next() < 0.5 ? 3 : 1, 1, 0x9a8148)
    }
  }
}

export function lantern(raster: Raster, x: number, y: number): void {
  block(raster, x, y - 6, 1, 4, ROOF.gap)
  glow(raster, x, y + 4, 14, 14, WARM, 0.35)
  ellipse(raster, x, y + 4, 5, 6, LANTERN.shade)
  ellipse(raster, x, y + 4, 4, 5, LANTERN.body)
  ellipse(raster, x - 1, y + 3, 2, 4, LANTERN.light)
  block(raster, x - 1, y + 2, 1, 4, LANTERN.core)
  block(raster, x - 3, y - 2, 7, 2, LANTERN.gold)
  block(raster, x - 3, y + 10, 7, 2, LANTERN.gold)
  block(raster, x, y + 12, 1, 4, LANTERN.body)
}

function house(raster: Raster, rng: Rng, left: number, width: number): void {
  const top = 6 + rng.int(5)
  const eave = top + EAVE
  block(raster, left + 6, eave, width - 12, FOOT + 6 - eave, rng.pick(PLASTER))
  block(raster, left + 6, eave, width - 12, 8, ROOF.gap, 0.6)
  for (let speck = 0; speck < width * 2; speck++) {
    dot(raster, left + between(rng, 6, width - 6), between(rng, eave + 8, FOOT), WOOD.dark, 0.35)
  }
  const middle = left + Math.floor(width / 2)
  door(raster, middle - 14, FOOT - 24)
  for (const side of [-1, 1]) latticeWindow(raster, middle - 11 + side * Math.floor(width * 0.29), FOOT - 21)
  for (const x of [left + 7, middle - 24, middle + 22, left + width - 11]) {
    block(raster, x, eave, 4, FOOT + 6 - eave, WOOD.body)
    block(raster, x, eave, 1, FOOT + 6 - eave, WOOD.light)
  }
  block(raster, left + 3, FOOT + 6, width - 6, 5, 0x393733)
  block(raster, left + 3, FOOT + 6, width - 6, 1, 0x4d4a43)
  block(raster, left + 3, FOOT + 11, width - 6, 6, 0x0b0908, 0.5)
  roof(raster, left, width, top)
  signboard(raster, rng, middle - 20, eave + 5)
  for (const x of [middle - 29, middle + 29]) {
    lantern(raster, x, eave + 8)
    glow(raster, x, FOOT + 26, 38, 18, WARM, 0.16)
  }
}

export function street(raster: Raster, rng: Rng): void {
  block(raster, 0, 0, raster.width, FOOT + 6, 0x14110f)
  for (let left = -24; left < raster.width; ) {
    const width = Math.round(between(rng, 150, 196))
    house(raster, rng, left, width)
    left += width + 4
  }
}

function coping(raster: Raster, left: number, top: number, bottom: number): void {
  for (let y = top; y < bottom; y++) {
    const groove = (y - top) % 8
    const color = groove === 0 ? ROOF.gap : groove < 3 ? ROOF.light : groove < 6 ? ROOF.tile : ROOF.shade
    block(raster, left, y, 20, 1, color)
    dot(raster, left, y, ROOF.gap)
    dot(raster, left + 19, y, ROOF.gap)
  }
  block(raster, left + 8, top, 4, bottom - top, ROOF.shade)
  block(raster, left + 8, top, 1, bottom - top, ROOF.ridge)
  block(raster, left + 2, top - 3, 16, 5, ROOF.ridge)
}

export function jar(raster: Raster, x: number, y: number, size: number): void {
  ellipse(raster, x + 3, y + size * 0.8, size + 2, size * 0.45, 0x0b0908, 0.5)
  ellipse(raster, x, y, size, size, 0x221a15)
  ellipse(raster, x, y, size - 1, size - 1, 0x3d2b20)
  ellipse(raster, x - size * 0.3, y - size * 0.2, size * 0.3, size * 0.5, 0x563d2b)
  ellipse(raster, x, y - size * 0.85, size * 0.6, size * 0.3, 0x221a15)
  ellipse(raster, x, y - size, size * 0.45, size * 0.2, 0x4a3a2c)
}

function crate(raster: Raster, x: number, y: number): void {
  block(raster, x - 6, y + 8, 20, 4, 0x0b0908, 0.45)
  block(raster, x - 8, y - 8, 17, 17, WOOD.dark)
  block(raster, x - 7, y - 7, 15, 6, WOOD.light)
  block(raster, x - 7, y, 15, 8, WOOD.body)
  for (let step = 0; step < 8; step++) block(raster, x - 7 + step * 2, y + step, 2, 1, WOOD.dark)
}

function lampPost(raster: Raster, x: number, y: number): void {
  glow(raster, x, y + 36, 42, 22, WARM, 0.18)
  ellipse(raster, x + 3, y + 37, 8, 3, 0x0b0908, 0.55)
  block(raster, x - 2, y, 4, 37, WOOD.body)
  block(raster, x - 2, y, 1, 37, WOOD.light)
  block(raster, x - 4, y + 33, 8, 5, 0x393733)
  block(raster, x - 8, y - 1, 17, 3, WOOD.dark)
  for (const side of [-7, 7]) lantern(raster, x + side, y + 7)
}

export function sideWalls(raster: Raster, rng: Rng): void {
  const { width, height } = raster
  for (const towards of [1, -1]) {
    const from = towards === 1 ? 0 : width
    const left = towards === 1 ? 0 : width - 20
    block(raster, from + (towards === 1 ? 20 : -30), FOOT + 10, 10, height - FOOT - 30, 0x0b0908, 0.45)
    coping(raster, left, FOOT + 10, height - 16)
    for (let y = 120; y < height - 80; y += 138) {
      lampPost(raster, from + towards * 36, y)
      const goods = y + 82 + rng.int(10)
      if (rng.next() < 0.5) {
        jar(raster, from + towards * 33, goods, 8)
        jar(raster, from + towards * 45, goods + 7, 6)
      } else {
        crate(raster, from + towards * 33, goods)
      }
    }
  }
}

export function frontWall(raster: Raster, rng: Rng): void {
  const { width, height } = raster
  block(raster, 0, height - 24, width, 6, 0x0b0908, 0.5)
  for (let x = 0; x < width; x++) {
    const groove = x % 9
    const color = groove === 0 ? ROOF.gap : groove < 4 ? ROOF.light : groove < 7 ? ROOF.tile : ROOF.shade
    block(raster, x, height - 18, 1, 18, color)
    block(raster, x, height - 18, 1, 3, ROOF.ridge)
    dot(raster, x, height - 15, ROOF.gap)
  }
  for (let x = 70; x < width - 40; x += 150) {
    const at = x + between(rng, -30, 30)
    jar(raster, at, height - 23, 7)
    jar(raster, at + 14, height - 21, 5)
  }
}

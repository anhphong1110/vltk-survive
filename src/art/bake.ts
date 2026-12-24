import type { Scene } from 'phaser'
import { ANIM_KEYS, ANIM_LENGTHS, CLEAR, type AnimKey, type PixelSprite } from './pixels'
import type { Raster } from './scenery/raster'

export const frameName = (anim: AnimKey, index: number) => `${anim}/${index}`

export function bakeSprite(scene: Scene, key: string, sprite: PixelSprite): void {
  if (scene.textures.exists(key)) return
  const { width, height, palette, frames } = sprite
  const texture = scene.textures.createCanvas(key, width * Math.max(...Object.values(ANIM_LENGTHS)), height * ANIM_KEYS.length)!
  ANIM_KEYS.forEach((anim, row) => {
    frames[anim].forEach((pixels, index) => {
      paintPixels(texture.context, pixels, palette, index * width, row * height)
      texture.add(frameName(anim, index), 0, index * width, row * height, width, height)
    })
  })
  texture.refresh()
}

export function bakePixels(scene: Scene, key: string, pixels: string[], palette: Record<string, string>): void {
  if (scene.textures.exists(key)) return
  const texture = scene.textures.createCanvas(key, pixels[0].length, pixels.length)!
  paintPixels(texture.context, pixels, palette, 0, 0)
  texture.refresh()
}

export function bakeAtlas(scene: Scene, key: string, sprites: Record<string, string[]>, palette: Record<string, string>): void {
  if (scene.textures.exists(key)) return
  const entries = Object.entries(sprites)
  const cell = Math.max(...entries.map(([, rows]) => rows.length)) + 1
  const texture = scene.textures.createCanvas(key, cell * entries.length, cell)!
  entries.forEach(([name, rows], index) => {
    paintPixels(texture.context, rows, palette, index * cell, 0)
    texture.add(name, 0, index * cell, 0, rows[0].length, rows.length)
  })
  texture.refresh()
}

export function bakeRaster(scene: Scene, key: string, raster: () => Raster): void {
  if (scene.textures.exists(key)) return
  const { width, height, data } = raster()
  const texture = scene.textures.createCanvas(key, width, height)!
  texture.context.putImageData(new ImageData(data, width, height), 0, 0)
  texture.refresh()
}

function paintPixels(context: CanvasRenderingContext2D, pixels: string[], palette: Record<string, string>, left: number, top: number): void {
  pixels.forEach((row, y) => {
    for (let start = 0, end = 1; start < row.length; start = end++) {
      while (row[end] === row[start]) end++
      if (row[start] === CLEAR) continue
      context.fillStyle = palette[row[start]]
      context.fillRect(left + start, top + y, end - start, 1)
    }
  })
}

import type { Scene } from 'phaser'

export const CLEAR = '.'

export function bakeAtlas(scene: Scene, key: string, sprites: Record<string, string[]>, palette: Record<string, string>): void {
  if (scene.textures.exists(key)) return
  const entries = Object.entries(sprites)
  const cell = Math.max(...entries.map(([, rows]) => rows.length)) + 1
  const texture = scene.textures.createCanvas(key, cell * entries.length, cell)!
  entries.forEach(([name, rows], index) => {
    paintPixels(texture.context, rows, palette, index * cell)
    texture.add(name, 0, index * cell, 0, rows[0].length, rows.length)
  })
  texture.refresh()
}

function paintPixels(context: CanvasRenderingContext2D, pixels: string[], palette: Record<string, string>, left: number): void {
  pixels.forEach((row, y) => {
    for (let start = 0, end = 1; start < row.length; start = end++) {
      while (row[end] === row[start]) end++
      if (row[start] === CLEAR) continue
      context.fillStyle = palette[row[start]]
      context.fillRect(left + start, y, end - start, 1)
    }
  })
}

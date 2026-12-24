export interface Raster {
  width: number
  height: number
  data: Uint8ClampedArray<ArrayBuffer>
}

export function createRaster(width: number, height: number): Raster {
  return { width, height, data: new Uint8ClampedArray(width * height * 4) }
}

export function dot({ width, height, data }: Raster, x: number, y: number, color: number, alpha = 1): void {
  const column = Math.round(x)
  const row = Math.round(y)
  if (column < 0 || row < 0 || column >= width || row >= height) return
  const at = (row * width + column) * 4
  data[at] += (((color >> 16) & 255) - data[at]) * alpha
  data[at + 1] += (((color >> 8) & 255) - data[at + 1]) * alpha
  data[at + 2] += ((color & 255) - data[at + 2]) * alpha
  data[at + 3] = 255
}

export function ellipse(raster: Raster, cx: number, cy: number, rx: number, ry: number, color: number, alpha = 1): void {
  for (let y = Math.floor(-ry); y <= ry; y++) {
    for (let x = Math.floor(-rx); x <= rx; x++) {
      if ((x / rx) ** 2 + (y / ry) ** 2 <= 1) dot(raster, cx + x, cy + y, color, alpha)
    }
  }
}

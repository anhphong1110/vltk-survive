import type { Scene } from 'phaser'
import { maskWedge } from '../geometry/wedge.ts'

export function wedgeTexture(scene: Scene, key: string, originX: number, originY: number, halfAngle: number): string {
  const name = `${key}#${halfAngle}`
  if (scene.textures.exists(name)) return name
  const source = scene.textures.get(key)
  const image = source.getSourceImage() as HTMLImageElement
  const canvas = scene.textures.createCanvas(name, image.width, image.height)!
  const context = canvas.getContext()
  context.drawImage(image, 0, 0)
  for (const frame of source.getFrameNames()) {
    const { cutX, cutY, cutWidth, cutHeight } = source.get(frame)
    const pixels = context.getImageData(cutX, cutY, cutWidth, cutHeight)
    maskWedge(pixels.data, cutWidth, { x: originX * cutWidth, y: originY * cutHeight }, halfAngle)
    context.putImageData(pixels, cutX, cutY)
    canvas.add(frame, 0, cutX, cutY, cutWidth, cutHeight)
  }
  canvas.refresh()
  return name
}

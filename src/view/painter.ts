import { BlendModes, type GameObjects, type Scene } from 'phaser'
import type { Point } from '../sim/arena'
import type { ShapeKey } from './shapes'

export interface Painter {
  begin(): void
  draw(shape: ShapeKey, x: number, y: number, width: number, height: number, color: number, alpha?: number, angle?: number): void
  disc(x: number, y: number, radius: number, color: number, alpha?: number): void
  ring(x: number, y: number, radius: number, color: number, alpha?: number): void
  line(from: Point, to: Point, width: number, color: number, alpha?: number): void
  end(): void
}

export function createPainter(scene: Scene, depth: number, { glow = false, fixed = false } = {}): Painter {
  const images: GameObjects.Image[] = []
  let used = 0

  const nextImage = (shape: ShapeKey) => {
    let image = images[used]
    if (!image) {
      image = scene.add.image(0, 0, shape).setDepth(depth)
      if (glow) image.setBlendMode(BlendModes.ADD)
      if (fixed) image.setScrollFactor(0)
      images.push(image)
    }
    used++
    return image
  }

  const painter: Painter = {
    begin() {
      used = 0
    },
    draw(shape, x, y, width, height, color, alpha = 1, angle = 0) {
      nextImage(shape)
        .setTexture(shape)
        .setPosition(x, y)
        .setDisplaySize(width, height)
        .setTint(color)
        .setAlpha(alpha)
        .setRotation(angle)
        .setVisible(true)
    },
    disc(x, y, radius, color, alpha) {
      painter.draw('disc', x, y, radius * 2, radius * 2, color, alpha)
    },
    ring(x, y, radius, color, alpha) {
      painter.draw('ring', x, y, radius * 2, radius * 2, color, alpha)
    },
    line(from, to, width, color, alpha) {
      const dx = to.x - from.x
      const dy = to.y - from.y
      painter.draw('square', from.x + dx / 2, from.y + dy / 2, Math.hypot(dx, dy), width, color, alpha, Math.atan2(dy, dx))
    },
    end() {
      for (let index = used; index < images.length; index++) images[index].setVisible(false)
    },
  }
  return painter
}

import { BlendModes, type GameObjects, type Math as PhaserMath, type Scene } from 'phaser'
import { GLYPH_ATLAS, isGlyph } from '../../art/effects/glyphs/index.ts'
import type { Painter } from '../layers.ts'

export interface LayerPainter extends Painter {
  begin(): void
  end(): number
  nudge(x: number, y: number): void
}

export function createPainter(scene: Scene, depth: number, { glow = false } = {}): LayerPainter {
  const images: GameObjects.Image[] = []
  const graphics = scene.add.graphics().setDepth(depth - 0.5)
  if (glow) graphics.setBlendMode(BlendModes.ADD)
  let used = 0

  const nextImage = (texture: string) => {
    let image = images[used]
    if (!image) {
      image = scene.add.image(0, 0, texture).setDepth(depth)
      if (glow) image.setBlendMode(BlendModes.ADD)
      images.push(image)
    }
    used++
    return image
  }

  const painter: LayerPainter = {
    begin() {
      used = 0
      graphics.clear()
    },
    draw(shape, x, y, width, height, color, alpha = 1, angle = 0) {
      const glyph = isGlyph(shape)
      const texture = glyph ? GLYPH_ATLAS : shape
      nextImage(texture)
        .setTexture(texture, glyph ? shape : undefined)
        .setFlipX(false)
        .setOrigin(0.5)
        .setPosition(x, y)
        .setDisplaySize(width, height)
        .setTint(color)
        .setAlpha(alpha)
        .setRotation(angle)
        .setVisible(true)
    },
    sprite(key, frame, x, y, { alpha = 1, angle = 0, scale = 1, width, height, originY = 0.5, tint = 0xffffff, flip = false } = {}) {
      const image = nextImage(key)
        .setTexture(key, frame)
        .setFlipX(flip)
        .setOrigin(0.5, originY)
        .setPosition(x, y)
        .setScale(scale)
      if (width !== undefined && height !== undefined) image.setDisplaySize(width, height)
      image.setTint(tint).setAlpha(alpha).setRotation(angle).setVisible(true)
    },
    line(from, to, width, color, alpha) {
      const dx = to.x - from.x
      const dy = to.y - from.y
      painter.draw('square', from.x + dx / 2, from.y + dy / 2, Math.hypot(dx, dy), width, color, alpha, Math.atan2(dy, dx))
    },
    polygon(points, color, alpha) {
      graphics.fillStyle(color, alpha).fillPoints(points as PhaserMath.Vector2[], true)
    },
    outline(points, width, color, alpha) {
      graphics.lineStyle(width, color, alpha).strokePoints(points as PhaserMath.Vector2[], true, true)
    },
    end() {
      for (let index = used; index < images.length; index++) images[index]!.setVisible(false)
      return used
    },
    nudge(x, y) {
      graphics.setPosition(x, y)
      for (let index = 0; index < used; index++) {
        const image = images[index]!
        image.setPosition(image.x + x, image.y + y)
      }
    },
  }
  return painter
}

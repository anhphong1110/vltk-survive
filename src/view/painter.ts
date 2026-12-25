import { BlendModes, type GameObjects, type Scene } from 'phaser'
import { GLYPH_ATLAS, isGlyph } from '../art/effects/glyphs'
import type { EffectPainter } from '../art/effects/painter'

export interface Painter extends EffectPainter {
  begin(): void
  disc(x: number, y: number, radius: number, color: number, alpha?: number): void
  ring(x: number, y: number, radius: number, color: number, alpha?: number): void
  end(): void
}

export function createPainter(scene: Scene, depth: number, { glow = false, fixed = false } = {}): Painter {
  const images: GameObjects.Image[] = []
  let used = 0

  const nextImage = (texture: string) => {
    let image = images[used]
    if (!image) {
      image = scene.add.image(0, 0, texture).setDepth(depth)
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
      image
        .setTint(tint)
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

import { BlendModes, type GameObjects, type Math as PhaserMath, type Scene } from 'phaser'
import { GLYPH_ATLAS, isGlyph } from '../../art/effects/glyphs/index.ts'
import type { GroundMatrix } from '../../art/effects/painter.ts'
import type { Painter } from '../layers.ts'
import { wedgeTexture } from './wedgeTexture.ts'

export interface LayerPainter extends Painter {
  begin(): void
  end(): number
  nudge(x: number, y: number): void
  forget(textures: ReadonlySet<string>): void
}

interface Slot {
  upright: GameObjects.Image
  turned?: { frame: GameObjects.Container; image: GameObjects.Image }
}

export function createPainter(scene: Scene, depth: number, { glow = false } = {}): LayerPainter {
  const slots: Slot[] = []
  const shown: (GameObjects.Image | GameObjects.Container)[] = []
  const graphics = scene.add.graphics().setDepth(depth - 0.5)
  if (glow) graphics.setBlendMode(BlendModes.ADD)
  let used = 0

  const newImage = (texture: string) => {
    const image = scene.add.image(0, 0, texture).setDepth(depth)
    if (glow) image.setBlendMode(BlendModes.ADD)
    return image
  }

  const nextSlot = (texture: string) => (slots[used] ??= { upright: newImage(texture) })

  const turnedAbove = (upright: GameObjects.Image, texture: string) => {
    const image = newImage(texture)
    const frame = scene.add.container(0, 0, [image]).setDepth(depth)
    scene.children.moveTo(frame, scene.children.getIndex(upright) + 1)
    return { frame, image }
  }

  const nextImage = (texture: string) => {
    const slot = nextSlot(texture)
    slot.turned?.frame.setVisible(false)
    shown[used++] = slot.upright
    return slot.upright
  }

  const nextTurnedImage = (texture: string, x: number, y: number, { spin, scaleX, scaleY }: GroundMatrix) => {
    const slot = nextSlot(texture)
    const { frame, image } = (slot.turned ??= turnedAbove(slot.upright, texture))
    slot.upright.setVisible(false)
    frame.setPosition(x, y).setScale(scaleX, scaleY).setRotation(spin).setVisible(true)
    shown[used++] = frame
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
    sprite(key, frame, x, y, options = {}) {
      const { alpha = 1, angle = 0, scale = 1, width, height, originX = 0.5, originY = 0.5 } = options
      const { tint = 0xffffff, flip = false, matrix, wedge } = options
      const texture = wedge === undefined ? key : wedgeTexture(scene, key, originX, originY, wedge)
      const image = matrix ? nextTurnedImage(texture, x, y, matrix) : nextImage(texture).setPosition(x, y)
      image
        .setTexture(texture, frame)
        .setFlipX(flip)
        .setOrigin(originX, originY)
        .setScale(scale)
      if (width !== undefined && height !== undefined) image.setDisplaySize(width, height)
      image.setTint(tint).setAlpha(alpha).setRotation(angle + (matrix?.tilt ?? 0)).setVisible(true)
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
      for (let index = used; index < slots.length; index++) {
        slots[index]!.upright.setVisible(false)
        slots[index]!.turned?.frame.setVisible(false)
      }
      return used
    },
    nudge(x, y) {
      graphics.setPosition(x, y)
      for (let index = 0; index < used; index++) {
        const object = shown[index]!
        object.setPosition(object.x + x, object.y + y)
      }
    },
    forget(textures) {
      for (const image of slots.flatMap(({ upright, turned }) => (turned ? [upright, turned.image] : [upright]))) {
        if (textures.has(image.texture.key)) image.setTexture('__DEFAULT').setVisible(false)
      }
    },
  }
  return painter
}

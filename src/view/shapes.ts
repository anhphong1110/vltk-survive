import type { GameObjects, Scene } from 'phaser'
import { COLORS } from './colors'

export type ShapeKey = 'disc' | 'ring' | 'square' | 'diamond'

const SIZE = 64
const RING_WIDTH = 3

const SHAPES: Record<ShapeKey, (graphics: GameObjects.Graphics) => void> = {
  disc: (graphics) => graphics.fillCircle(SIZE / 2, SIZE / 2, SIZE / 2),
  ring: (graphics) => graphics.lineStyle(RING_WIDTH, COLORS.white).strokeCircle(SIZE / 2, SIZE / 2, (SIZE - RING_WIDTH) / 2),
  square: (graphics) => graphics.fillRect(0, 0, SIZE, SIZE),
  diamond: (graphics) => {
    const half = SIZE / 2
    graphics.fillTriangle(0, half, half, 0, SIZE, half).fillTriangle(0, half, half, SIZE, SIZE, half)
  },
}

export function bakeShapes(scene: Scene): void {
  for (const [key, draw] of Object.entries(SHAPES)) {
    if (scene.textures.exists(key)) continue
    const graphics = scene.make.graphics({}, false).fillStyle(COLORS.white)
    draw(graphics)
    graphics.generateTexture(key, SIZE, SIZE)
    graphics.destroy()
  }
}

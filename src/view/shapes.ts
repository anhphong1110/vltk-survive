import type { GameObjects, Scene } from 'phaser'
import { GLYPH_ATLAS, GLYPH_PALETTE, GLYPHS } from '../art/effects/glyphs'
import { bakeAtlas } from '../art/effects/glyphs/atlas'
import type { EffectShape } from '../art/effects/painter'
import { COLORS } from './colors'

export type ShapeKey = EffectShape

const SIZE = 64
const RING_WIDTH = 3

const SHAPES: Partial<Record<ShapeKey, (graphics: GameObjects.Graphics) => void>> = {
  disc: (graphics) => graphics.fillCircle(SIZE / 2, SIZE / 2, SIZE / 2),
  ring: (graphics) => graphics.lineStyle(RING_WIDTH, COLORS.white).strokeCircle(SIZE / 2, SIZE / 2, (SIZE - RING_WIDTH) / 2),
  square: (graphics) => graphics.fillRect(0, 0, SIZE, SIZE),
  diamond: (graphics) => {
    const half = SIZE / 2
    graphics.fillTriangle(0, half, half, 0, SIZE, half).fillTriangle(0, half, half, SIZE, SIZE, half)
  },
}

export function bakeShapes(scene: Scene): void {
  bakeAtlas(scene, GLYPH_ATLAS, GLYPHS, GLYPH_PALETTE)
  for (const [key, draw] of Object.entries(SHAPES)) {
    if (scene.textures.exists(key)) continue
    const graphics = scene.make.graphics({}, false).fillStyle(COLORS.white)
    draw(graphics)
    graphics.generateTexture(key, SIZE, SIZE)
    graphics.destroy()
  }
  bakeGradient(scene, 'glow', (context) => context.createRadialGradient(SIZE / 2, SIZE / 2, 0, SIZE / 2, SIZE / 2, SIZE / 2), [1, 0.55, 0.16, 0])
  bakeGradient(scene, 'soft', (context) => context.createLinearGradient(0, 0, 0, SIZE), [0, 0.3, 1, 0.3, 0])
  bakeGradient(
    scene,
    'halo',
    (context) => context.createRadialGradient(SIZE / 2, SIZE / 2, 0, SIZE / 2, SIZE / 2, SIZE / 2),
    [0, 0, 0, 0, 0, 0.1, 0.45, 1, 0],
  )
}

function bakeGradient(scene: Scene, key: ShapeKey, create: (context: CanvasRenderingContext2D) => CanvasGradient, alphas: number[]): void {
  if (scene.textures.exists(key)) return
  const texture = scene.textures.createCanvas(key, SIZE, SIZE)!
  const gradient = create(texture.context)
  alphas.forEach((alpha, index) => gradient.addColorStop(index / (alphas.length - 1), `rgba(255, 255, 255, ${alpha})`))
  texture.context.fillStyle = gradient
  texture.context.fillRect(0, 0, SIZE, SIZE)
  texture.refresh()
}

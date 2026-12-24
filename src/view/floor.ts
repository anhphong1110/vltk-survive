import type { GameObjects, Scene } from 'phaser'
import { ARENA } from '../sim/world'
import { COLORS } from './colors'

const TILE = 48
const BORDER = 4

export function drawFloor(scene: Scene, depth: number): GameObjects.Graphics {
  const graphics = scene.add.graphics().setDepth(depth)
  graphics.fillStyle(COLORS.ground).fillRect(0, 0, ARENA.w, ARENA.h)
  graphics.fillStyle(COLORS.groundLine)
  for (let x = TILE; x < ARENA.w; x += TILE) graphics.fillRect(x, 0, 1, ARENA.h)
  for (let y = TILE; y < ARENA.h; y += TILE) graphics.fillRect(0, y, ARENA.w, 1)
  graphics.lineStyle(BORDER, COLORS.border).strokeRect(BORDER / 2, BORDER / 2, ARENA.w - BORDER, ARENA.h - BORDER)
  return graphics
}

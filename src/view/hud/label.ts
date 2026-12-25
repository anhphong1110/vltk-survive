import type { Scene, GameObjects } from 'phaser'
import { renderScale } from '../display'
import { TEXT, textStyle } from '../theme'

export function hudLabel(scene: Scene, depth: number, x: number, y: number, originX: number, size: number = TEXT.body): GameObjects.Text {
  return scene.add
    .text(x, y, '', { ...textStyle(size), resolution: renderScale(scene), align: 'center', stroke: '#000000', strokeThickness: 3 })
    .setOrigin(originX, 0)
    .setScrollFactor(0)
    .setDepth(depth)
}

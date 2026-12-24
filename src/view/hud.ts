import type { Scene } from 'phaser'
import { VIEW, waveDef, type World } from '../sim/world'
import { COLORS } from './colors'
import { createPainter, type Painter } from './painter'
import { TEXT_STYLE } from './theme'

export interface Hud {
  draw(world: World, message: string | null): void
}

const BAR_WIDTH = 150
const MARGIN = 10

export function createHud(scene: Scene, depth: number, purse: number): Hud {
  const painter = createPainter(scene, depth, { fixed: true })
  const label = (x: number, y: number, originX: number, fontSize = 13) =>
    scene.add
      .text(x, y, '', { ...TEXT_STYLE, fontSize: `${fontSize}px`, align: 'center', stroke: '#000000', strokeThickness: 3 })
      .setOrigin(originX, 0)
      .setScrollFactor(0)
      .setDepth(depth + 1)
  const health = label(MARGIN + BAR_WIDTH + 8, MARGIN - 3, 0)
  const dash = label(MARGIN + BAR_WIDTH + 8, MARGIN + 12, 0, 10)
  const timer = label(VIEW.w / 2, MARGIN - 4, 0.5, 18)
  const silver = label(VIEW.w - MARGIN, MARGIN - 3, 1)
  const banner = label(VIEW.w / 2, VIEW.h / 2, 0.5, 18).setOrigin(0.5)

  return {
    draw(world, message) {
      const { hero, build } = world
      const length = waveDef(world.wave).duration
      painter.begin()
      bar(painter, MARGIN, 10, hero.hp / hero.maxHp, COLORS.health)
      bar(painter, MARGIN + 14, 6, 1 - hero.dashCooldown / build.stats.dashCooldown, COLORS.dash)
      if (message) painter.draw('square', VIEW.w / 2, VIEW.h / 2, VIEW.w, 80, COLORS.black, 0.7)
      painter.end()
      health.setText(`${Math.ceil(hero.hp)}/${hero.maxHp}`)
      dash.setText('Khinh công')
      timer.setText(length === null ? `Màn ${world.wave}` : `Màn ${world.wave} · ${Math.ceil(Math.max(0, length - world.time))}`)
      silver.setText(`Bạc: ${purse + world.collected}`)
      banner.setText(message ?? '').setVisible(message !== null)
    },
  }
}

function bar(painter: Painter, top: number, height: number, ratio: number, color: number): void {
  const filled = BAR_WIDTH * Math.min(Math.max(ratio, 0), 1)
  painter.draw('square', MARGIN + BAR_WIDTH / 2, top + height / 2, BAR_WIDTH + 2, height + 2, COLORS.black, 0.8)
  painter.draw('square', MARGIN + filled / 2, top + height / 2, filled, height, color)
}

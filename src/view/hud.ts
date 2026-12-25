import type { Scene } from 'phaser'
import { isBoss } from '../data/bosses'
import { VIEW, viewRect, waveDef, type World } from '../sim/world'
import { bossHealth, edgeArrow } from './bossMarkers'
import { COLORS } from './colors'
import { renderScale } from './display'
import { createPainter, type Painter } from './painter'
import { TEXT, textStyle } from './theme'

export interface Hud {
  draw(world: World, message: string | null): void
}

const BAR_WIDTH = 150
const MARGIN = 10
const BOSS_BAR_WIDTH = 240
const BOSS_BAR_HEIGHT = 7
const BOSS_BAR_TOP = 30

export interface Purse {
  gold: number
  exp: number
}

export function createHud(scene: Scene, depth: number, purse: Purse): Hud {
  const painter = createPainter(scene, depth, { fixed: true })
  const label = (x: number, y: number, originX: number, size: number = TEXT.body) =>
    scene.add
      .text(x, y, '', { ...textStyle(size), resolution: renderScale(scene), align: 'center', stroke: '#000000', strokeThickness: 3 })
      .setOrigin(originX, 0)
      .setScrollFactor(0)
      .setDepth(depth + 1)
  const health = label(MARGIN + BAR_WIDTH + 8, MARGIN - 3, 0)
  const dash = label(MARGIN + BAR_WIDTH + 8, MARGIN + 13, 0, TEXT.small)
  const timer = label(VIEW.w / 2, MARGIN - 4, 0.5, TEXT.heading)
  const earnings = label(VIEW.w - MARGIN, MARGIN - 3, 1).setAlign('right')
  const banner = label(VIEW.w / 2, VIEW.h / 2, 0.5, TEXT.heading).setOrigin(0.5)
  const bossName = label(VIEW.w / 2, BOSS_BAR_TOP + BOSS_BAR_HEIGHT + 1, 0.5)

  return {
    draw(world, message) {
      const { hero, build } = world
      const length = waveDef(world.wave).duration
      const boss = bossHealth(world)
      painter.begin()
      bar(painter, MARGIN, 10, hero.hp / hero.maxHp, COLORS.health)
      bar(painter, MARGIN + 14, 6, 1 - hero.dashCooldown / build.stats.dashCooldown, COLORS.dash)
      if (boss) {
        bar(painter, BOSS_BAR_TOP, BOSS_BAR_HEIGHT, boss.ratio, COLORS.danger, (VIEW.w - BOSS_BAR_WIDTH) / 2, BOSS_BAR_WIDTH)
        drawBossArrows(painter, world)
      }
      if (message) painter.draw('square', VIEW.w / 2, VIEW.h / 2, VIEW.w, 80, COLORS.black, 0.7)
      painter.end()
      bossName.setText(boss?.name ?? '')
      health.setText(`${Math.ceil(hero.hp)}/${hero.maxHp}`)
      dash.setText('Khinh công')
      const stage = length === null ? `Màn ${world.wave}` : `Màn ${world.wave} · ${Math.ceil(Math.max(0, length - world.time))}`
      timer.setText(world.training ? 'Sân tập · K: Võ Công' : stage)
      earnings.setText(`Vàng: ${purse.gold + world.collected}\nKinh nghiệm: ${purse.exp + world.expGained}`)
      banner.setText(message ?? '').setVisible(message !== null)
    },
  }
}

function drawBossArrows(painter: Painter, world: World): void {
  const view = viewRect(world.hero)
  for (const enemy of world.enemies) {
    const arrow = isBoss(enemy.kind) ? edgeArrow(view, enemy) : null
    if (!arrow) continue
    painter.draw('diamond', arrow.x, arrow.y, 26, 18, COLORS.black, 0.9, arrow.angle)
    painter.draw('diamond', arrow.x, arrow.y, 20, 12, COLORS.danger, 1, arrow.angle)
  }
}

function bar(painter: Painter, top: number, height: number, ratio: number, color: number, left = MARGIN, width = BAR_WIDTH): void {
  const filled = width * Math.min(Math.max(ratio, 0), 1)
  painter.draw('square', left + width / 2, top + height / 2, width + 2, height + 2, COLORS.black, 0.8)
  painter.draw('square', left + filled / 2, top + height / 2, filled, height, color)
}

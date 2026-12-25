import type { Scene } from 'phaser'
import { VIEW, waveDef, type World } from '../../sim/world'
import type { bossHealth } from '../bossMarkers'
import { COLORS } from '../colors'
import type { Painter } from '../painter'
import { TEXT } from '../theme'
import { hudLabel } from './label'
import type { ZoneAlphas } from './zones'

export interface Purse {
  gold: number
  exp: number
}

const BAR_WIDTH = 150
const MARGIN = 10
const BOSS_BAR_WIDTH = 240
const BOSS_BAR_HEIGHT = 7
const BOSS_BAR_TOP = 30

export function createVitals(scene: Scene, depth: number, purse: Purse) {
  const label = (x: number, y: number, originX: number, size?: number) => hudLabel(scene, depth + 1, x, y, originX, size)
  const health = label(MARGIN + BAR_WIDTH + 8, MARGIN - 3, 0)
  const dash = label(MARGIN + BAR_WIDTH + 8, MARGIN + 13, 0, TEXT.small)
  const timer = label(VIEW.w / 2, MARGIN - 4, 0.5, TEXT.heading)
  const earnings = label(VIEW.w - MARGIN, MARGIN - 3, 1).setAlign('right')
  const bossName = label(VIEW.w / 2, BOSS_BAR_TOP + BOSS_BAR_HEIGHT + 1, 0.5)

  return {
    draw(painter: Painter, world: World, boss: ReturnType<typeof bossHealth>, alphas: ZoneAlphas): void {
      const { hero, build } = world
      const length = waveDef(world.wave).duration
      bar(painter, MARGIN, 10, hero.hp / hero.maxHp, COLORS.health, alphas.topLeft)
      bar(painter, MARGIN + 14, 6, 1 - hero.dashCooldown / build.stats.dashCooldown, COLORS.dash, alphas.topLeft)
      if (boss) {
        const left = (VIEW.w - BOSS_BAR_WIDTH) / 2
        bar(painter, BOSS_BAR_TOP, BOSS_BAR_HEIGHT, boss.ratio, COLORS.danger, alphas.topCenter, left, BOSS_BAR_WIDTH)
      }
      bossName.setText(boss?.name ?? '').setAlpha(alphas.topCenter)
      health.setText(`${Math.ceil(hero.hp)}/${hero.maxHp}`).setAlpha(alphas.topLeft)
      dash.setText('Khinh công').setAlpha(alphas.topLeft)
      const stage = length === null ? `Màn ${world.wave}` : `Màn ${world.wave} · ${Math.ceil(Math.max(0, length - world.time))}`
      timer.setText(world.training ? 'Sân tập · K: Võ Công' : stage).setAlpha(alphas.topCenter)
      earnings.setText(`Vàng: ${purse.gold + world.collected}\nKinh nghiệm: ${purse.exp + world.expGained}`).setAlpha(alphas.topRight)
    },
  }
}

function bar(
  painter: Painter,
  top: number,
  height: number,
  ratio: number,
  color: number,
  alpha: number,
  left = MARGIN,
  width = BAR_WIDTH,
): void {
  const filled = width * Math.min(Math.max(ratio, 0), 1)
  painter.draw('square', left + width / 2, top + height / 2, width + 2, height + 2, COLORS.black, alpha * 0.8)
  painter.draw('square', left + filled / 2, top + height / 2, filled, height, color, alpha)
}

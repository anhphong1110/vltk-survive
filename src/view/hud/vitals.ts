import type { Scene } from 'phaser'
import { VIEW, waveDef, type World } from '../../sim/world'
import type { bossHealth } from '../bossMarkers'
import { COLORS } from '../colors'
import type { Painter } from '../painter'
import { TEXT } from '../theme'
import { hudLabel } from './label'
import type { BackingAlphas } from './zones'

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
    draw(painter: Painter, world: World, boss: ReturnType<typeof bossHealth>, alphas: BackingAlphas): void {
      const { hero, build } = world
      const length = waveDef(world.wave).duration
      bar(painter, MARGIN, 10, hero.hp / hero.maxHp, COLORS.health, alphas.topLeft)
      bar(painter, MARGIN + 14, 6, 1 - hero.dashCooldown / build.stats.dashCooldown, COLORS.dash, alphas.topLeft)
      if (boss) {
        const left = (VIEW.w - BOSS_BAR_WIDTH) / 2
        bar(painter, BOSS_BAR_TOP, BOSS_BAR_HEIGHT, boss.ratio, COLORS.danger, alphas.topCenter, left, BOSS_BAR_WIDTH)
        frame(painter, left - 2, BOSS_BAR_TOP - 2, BOSS_BAR_WIDTH + 4, BOSS_BAR_HEIGHT + 4)
      }
      health.setText(`${Math.ceil(hero.hp)}/${hero.maxHp}`)
      dash.setText('Khinh công')
      const stage = length === null ? `Màn ${world.wave}` : `Màn ${world.wave} · ${Math.ceil(Math.max(0, length - world.time))}`
      timer.setText(world.training ? 'K: Võ Công · B: Trang Bị' : stage)
      earnings.setText(`Vàng: ${purse.gold + world.collected}\nKinh nghiệm: ${purse.exp + world.expGained}`)
      bossName.setText(boss?.name ?? '')
    },
  }
}

function frame(painter: Painter, left: number, top: number, width: number, height: number): void {
  for (const y of [top + 0.5, top + height - 0.5]) painter.draw('square', left + width / 2, y, width, 1, COLORS.silver)
  for (const x of [left + 0.5, left + width - 0.5]) painter.draw('square', x, top + height / 2, 1, height, COLORS.silver)
}

function bar(
  painter: Painter,
  top: number,
  height: number,
  ratio: number,
  color: number,
  trackAlpha: number,
  left = MARGIN,
  width = BAR_WIDTH,
): void {
  const filled = width * Math.min(Math.max(ratio, 0), 1)
  const middle = top + height / 2
  const outline = filled > 0 ? filled + 2 : 0
  painter.draw('square', left + width / 2, middle, width + 2, height + 2, COLORS.black, trackAlpha * 0.8)
  painter.draw('square', left + filled / 2, middle, outline, height + 2, COLORS.black)
  painter.draw('square', left + filled / 2, middle, filled, height, color)
}

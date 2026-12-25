import type { Scene } from 'phaser'
import { isBoss } from '../data/bosses'
import { VIEW, viewRect, type World } from '../sim/world'
import { bossHealth, edgeArrow, type Arrow } from './bossMarkers'
import { COLORS } from './colors'
import { createBuffSlot } from './hud/buffSlots'
import { hudLabel } from './hud/label'
import { createSkillRow } from './hud/skillRow'
import { createVitals, type Purse } from './hud/vitals'
import { createBackingFade } from './hud/zones'
import { createPainter, type Painter } from './painter'
import { TEXT } from './theme'

export type { Purse }

export interface Hud {
  draw(world: World, message: string | null): void
}

export function createHud(scene: Scene, depth: number, purse: Purse): Hud {
  const back = createPainter(scene, depth, { fixed: true })
  const overlay = createPainter(scene, depth + 0.5, { fixed: true })
  const vitals = createVitals(scene, depth, purse)
  const skills = createSkillRow(scene, depth)
  const buffs = ([0, 1] as const).map((side) => createBuffSlot(scene, depth, side))
  const banner = hudLabel(scene, depth + 1, VIEW.w / 2, VIEW.h / 2, 0.5, TEXT.heading).setOrigin(0.5)
  const backingAlphas = createBackingFade()

  return {
    draw(world, message) {
      const arrows = bossArrows(world)
      const alphas = backingAlphas(world, arrows)
      back.begin()
      overlay.begin()
      if (message) back.draw('square', VIEW.w / 2, VIEW.h / 2, VIEW.w, 80, COLORS.black, 0.7)
      vitals.draw(back, world, bossHealth(world), alphas)
      skills.draw(back, overlay, world, alphas.bottom)
      buffs.forEach((slot, side) => slot.draw(back, overlay, world.buffs[side], alphas.bottom))
      drawArrows(overlay, arrows)
      back.end()
      overlay.end()
      banner.setText(message ?? '').setVisible(message !== null)
    },
  }
}

function bossArrows(world: World): Arrow[] {
  const view = viewRect(world.hero)
  return world.enemies.flatMap((enemy) => (isBoss(enemy.kind) ? (edgeArrow(view, enemy) ?? []) : []))
}

function drawArrows(painter: Painter, arrows: readonly Arrow[]): void {
  for (const { x, y, angle } of arrows) {
    painter.draw('diamond', x, y, 26, 18, COLORS.black, 0.9, angle)
    painter.draw('diamond', x, y, 20, 12, COLORS.danger, 1, angle)
  }
}

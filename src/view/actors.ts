import { ALLY_SCARF, foeKey, paintFoe } from '../art/figures/foes'
import { paintHero, type Pose } from '../art/figures/hero'
import { feetBelow, type Figure } from '../art/figures/types'
import { BOLT, SCARF_COLORS, tintOf } from '../art/palette'
import { elementOfSect } from '../data/sects'
import type { CharacterDef } from '../data/types'
import { isDashing } from '../sim/hero'
import type { Coin, Enemy, World } from '../sim/world'
import { COLORS, ELEMENT_COLORS } from './colors'
import type { Painter } from './painter'
import { enemyColumn, foeFigure } from './sprites'

export function drawCoins(painter: Painter, coins: readonly Coin[]): void {
  for (const { x, y } of coins) painter.draw('diamond', x, y, 6, 8, COLORS.silver)
}

export function drawShadows(painter: Painter, enemies: readonly Enemy[]): void {
  for (const { x, y, radius } of enemies) painter.draw('disc', x, y + feetBelow(radius), radius * 2.1, radius * 0.8, COLORS.black, 0.45)
}

export function drawEnemies(painter: Painter, world: World): void {
  const { enemies, hero, time } = world
  for (const enemy of [...enemies].sort((a, b) => a.y - b.y)) {
    const figure = foeFigure(enemy.kind)
    paintFoe(painter, foeKey(enemy.kind, enemy.rank), enemyColumn(enemy, time), { x: enemy.x, y: enemy.y + figure.feet }, {
      scarf: tintOf(SCARF_COLORS[enemy.element]),
      flip: enemy.x > hero.x,
    })
    drawStatuses(painter, enemy, figure)
  }
}

function drawStatuses(painter: Painter, enemy: Enemy, { tall }: Figure): void {
  const { x, y, radius } = enemy
  const feet = y + feetBelow(radius)
  const above = feet - tall - 4
  if (enemy.slowTime > 0) painter.draw('ring', x, feet, radius * 2.6, radius * 1.2, ELEMENT_COLORS.thuy)
  if (enemy.burnTime > 0) painter.draw('diamond', x - 4, above, 6, 9, ELEMENT_COLORS.hoa)
  if (enemy.poisonStacks > 0) painter.disc(x + 4, above, 3, ELEMENT_COLORS.moc)
  if (enemy.markTime > 0) {
    painter.ring(x, y, radius + 6, BOLT.mid, 0.9)
    painter.draw('diamond', x, above - 9, 8, 12, BOLT.core)
  }
}

export function drawAllies(painter: Painter, { allies, hero, time }: World): void {
  for (const [index, { x, y, radius }] of allies.entries()) {
    const feet = y + radius
    painter.draw('glow', x, feet, radius * 4.5, radius * 2, COLORS.heal, 0.5)
    painter.draw('disc', x, feet, radius * 2.2, radius * 0.8, COLORS.black, 0.45)
    painter.draw('ring', x, feet, radius * 2.8, radius * 1.2, COLORS.heal, 0.9)
    paintFoe(painter, 'ally', enemyColumn({ id: index }, time), { x, y: feet }, {
      scarf: tintOf(ALLY_SCARF),
      flip: x > hero.aim.target.x,
    })
  }
}

export function drawHero(painter: Painter, world: World, character: CharacterDef, pose: Pose): void {
  const { x, y, radius, heading, shield } = world.hero
  const color = ELEMENT_COLORS[elementOfSect(character.sect)]
  painter.draw('glow', x, y + radius - 1, 52, 24, color, 0.4)
  painter.draw('disc', x, y + radius - 1, 24, 9, COLORS.black, 0.5)
  painter.draw('ring', x, y + radius - 1, 30, 13, color, 0.7)
  if (isDashing(world.hero)) {
    for (const trail of [3, 2, 1]) {
      const behind = { x: x - heading.x * trail * 14, y: y - heading.y * trail * 14 }
      paintHero(painter, pose, behind, { alpha: 0.45 / trail, tint: color })
    }
  }
  paintHero(painter, pose, world.hero)
  if (shield + world.hero.ward > 0) painter.ring(x, y - 14, radius + 18, ELEMENT_COLORS.tho, 0.9)
  if (world.hero.braceTime > 0) painter.ring(x, y - 14, radius + 24, BOLT.core, 0.85)
}

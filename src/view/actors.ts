import { elementOfSect } from '../data/sects'
import type { SectId } from '../data/types'
import { isDashing } from '../sim/hero'
import type { Coin, Enemy, World } from '../sim/world'
import { COLORS, ELEMENT_COLORS, skillColor } from './colors'
import type { Painter } from './painter'

export function drawCoins(painter: Painter, coins: readonly Coin[]): void {
  for (const { x, y } of coins) painter.draw('diamond', x, y, 6, 8, COLORS.silver)
}

export function drawEnemies(painter: Painter, enemies: readonly Enemy[]): void {
  for (const enemy of enemies) {
    drawBody(painter, enemy)
    drawStatuses(painter, enemy)
  }
}

function drawBody(painter: Painter, { kind, element, x, y, radius }: Enemy): void {
  const color = ELEMENT_COLORS[element]
  if (kind === 'roiGiay') {
    painter.draw('diamond', x, y, radius * 2, radius * 2.4, color, 0.85)
    painter.draw('square', x, y, radius * 0.5, radius * 0.5, COLORS.black, 0.7)
    return
  }
  painter.disc(x, y, radius, COLORS.black, 0.8)
  painter.disc(x, y, radius - 2, color, 0.75)
  painter.draw('square', x, y - radius + 2, radius, 4, COLORS.trunk)
}

function drawStatuses(painter: Painter, enemy: Enemy): void {
  const { x, y, radius } = enemy
  if (enemy.slowTime > 0) painter.ring(x, y, radius + 3, ELEMENT_COLORS.thuy)
  if (enemy.burnTime > 0) painter.draw('diamond', x - 4, y - radius - 5, 6, 9, ELEMENT_COLORS.hoa)
  if (enemy.poisonStacks > 0) painter.disc(x + 4, y - radius - 5, 3, ELEMENT_COLORS.moc)
}

export function drawHero(painter: Painter, world: World, sect: SectId): void {
  const { x, y, radius, facing, shield } = world.hero
  const color = ELEMENT_COLORS[elementOfSect(sect)]
  if (isDashing(world.hero)) {
    for (const trail of [1, 2, 3]) {
      painter.disc(x - facing.x * trail * 12, y - facing.y * trail * 12, radius, color, 0.4 / trail)
    }
  }
  painter.disc(x, y, radius + 2, COLORS.black)
  painter.disc(x, y, radius, COLORS.white)
  painter.disc(x, y, radius - 4, color)
  painter.disc(x + facing.x * radius, y + facing.y * radius, 3, color)
  if (shield > 0) painter.ring(x, y, radius + 5, ELEMENT_COLORS.tho, 0.9)
  drawGuards(painter, world)
}

function drawGuards(painter: Painter, world: World): void {
  const { x, y, radius } = world.hero
  world.guards.forEach((guard, index) => {
    const color = skillColor(guard.skill.skillId)
    const orbit = radius + 9 + index * 4
    painter.ring(x, y, orbit, color, 0.8)
    for (let charge = 0; charge < guard.charges; charge++) {
      const angle = world.time * 2 + (charge / guard.charges) * Math.PI * 2
      painter.draw('square', x + Math.cos(angle) * orbit, y + Math.sin(angle) * orbit, 5, 5, color, 1, angle)
    }
  })
}

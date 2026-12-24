import { ENEMY_ART } from '../art/enemies'
import { elementOfSect } from '../data/sects'
import type { CharacterDef } from '../data/types'
import { isDashing } from '../sim/hero'
import type { Coin, Enemy, World } from '../sim/world'
import { COLORS, ELEMENT_COLORS, skillColor } from './colors'
import type { Painter } from './painter'
import { HERO_ORIGIN_Y, enemyFrame, hasCharacterArt, heroFrame } from './sprites'

export function drawCoins(painter: Painter, coins: readonly Coin[]): void {
  for (const { x, y } of coins) painter.draw('diamond', x, y, 6, 8, COLORS.silver)
}

export function drawShadows(painter: Painter, enemies: readonly Enemy[]): void {
  for (const { x, y, radius } of enemies) painter.draw('disc', x, y + radius - 2, radius * 2.1, radius * 0.8, COLORS.black, 0.45)
}

export function drawEnemies(painter: Painter, world: World): void {
  const { enemies, hero, time } = world
  for (const enemy of [...enemies].sort((a, b) => a.y - b.y)) {
    const art = ENEMY_ART[enemy.kind]
    if (art) {
      painter.sprite(`${enemy.kind}-${enemy.element}`, enemyFrame(enemy, hero, time), enemy.x, enemy.y, { originY: art.originY })
    } else drawBody(painter, enemy)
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
  const above = y - radius - (ENEMY_ART[enemy.kind]?.statusOffset ?? 5)
  if (enemy.slowTime > 0) painter.ring(x, y + radius / 2, radius + 3, ELEMENT_COLORS.thuy)
  if (enemy.burnTime > 0) painter.draw('diamond', x - 4, above, 6, 9, ELEMENT_COLORS.hoa)
  if (enemy.poisonStacks > 0) painter.disc(x + 4, above, 3, ELEMENT_COLORS.moc)
}

export function drawHero(painter: Painter, world: World, character: CharacterDef, moving: boolean): void {
  const { x, y, radius, facing, shield } = world.hero
  const color = ELEMENT_COLORS[elementOfSect(character.sect)]
  const dashing = isDashing(world.hero)
  const frame = heroFrame(facing, dashing, moving, world.time)
  painter.draw('disc', x, y + radius - 1, 24, 9, COLORS.black, 0.5)
  painter.draw('ring', x, y + radius - 1, 30, 13, color, 0.7)
  if (!hasCharacterArt(character.id)) painter.disc(x, y, radius, color)
  else {
    if (dashing) {
      for (const trail of [3, 2, 1]) {
        painter.sprite(character.id, frame, x - facing.x * trail * 14, y - facing.y * trail * 14, { originY: HERO_ORIGIN_Y, alpha: 0.45 / trail, tint: color })
      }
    }
    painter.sprite(character.id, frame, x, y, { originY: HERO_ORIGIN_Y })
  }
  if (shield > 0) painter.ring(x, y - 6, radius + 12, ELEMENT_COLORS.tho, 0.9)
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

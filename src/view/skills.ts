import type { Orbit } from '../sim/behaviors/orbit'
import type { Summon } from '../sim/behaviors/summon'
import { skillById } from '../data/skills'
import type { Area, Shot, World } from '../sim/world'
import { COLORS, skillColor } from './colors'
import type { Painter } from './painter'

const PULL_PERIOD = 0.5
const BLADE_TRAILS = [0, 0.12, 0.24]

export function drawSkills(painter: Painter, world: World): void {
  for (const area of world.areas) {
    if (area.owner === 'hero') drawArea(painter, world.time, area, area.skill ? skillColor(area.skill.skillId) : COLORS.white)
  }
  for (const orbit of world.orbits) drawOrbit(painter, world, orbit)
  for (const summon of world.summons) drawSummon(painter, world.time, summon)
  for (const shot of world.shots) {
    if (shot.owner === 'hero') drawShot(painter, world.time, shot, shot.skill ? skillColor(shot.skill.skillId) : COLORS.white)
  }
}

export function drawEnemyAttacks(painter: Painter, world: World): void {
  for (const area of world.areas) {
    if (area.owner === 'enemy') drawArea(painter, world.time, area, COLORS.danger)
  }
  for (const shot of world.shots) {
    if (shot.owner === 'enemy') drawHostileShot(painter, shot)
  }
}

function drawHostileShot(painter: Painter, { x, y, radius }: Shot): void {
  painter.disc(x, y, radius, COLORS.black)
  painter.ring(x, y, radius + 2, COLORS.danger)
  painter.disc(x, y, radius * 0.4, COLORS.danger)
}

function drawArea(painter: Painter, time: number, area: Area, color: number): void {
  const { x, y, radius } = area
  painter.disc(x, y, radius, color, 0.18)
  painter.ring(x, y, radius, color, 0.7)
  if (area.pull) painter.ring(x, y, radius * (1 - (time % PULL_PERIOD) / PULL_PERIOD), color, 0.9)
}

function drawShot(painter: Painter, time: number, shot: Shot, color: number): void {
  const { x, y, radius } = shot
  if (shot.motion === 'boomerang') {
    painter.draw('diamond', x, y, radius * 2.4, radius * 0.9, color, 1, time * 18)
    return
  }
  const heading = Math.atan2(shot.vy, shot.vx)
  painter.draw('disc', x, y, radius * 2.6, radius * 1.4, color, 0.85, heading)
  painter.disc(x, y, radius * 0.4, COLORS.white, 0.8)
}

function drawOrbit(painter: Painter, world: World, orbit: Orbit): void {
  const { hero } = world
  const color = skillColor(orbit.skill.skillId)
  painter.ring(hero.x, hero.y, orbit.radius, color, 0.25)
  for (let blade = 0; blade < orbit.count; blade++) {
    const bearing = orbit.angle + (blade / orbit.count) * Math.PI * 2
    for (const lag of BLADE_TRAILS) {
      const angle = bearing - lag
      const tip = { x: hero.x + Math.cos(angle) * orbit.radius, y: hero.y + Math.sin(angle) * orbit.radius }
      painter.line(hero, tip, 4, color, 0.8 - lag * 2.5)
      if (lag === 0) painter.draw('diamond', tip.x, tip.y, 18, 9, color, 1, angle)
    }
  }
}

function drawSummon(painter: Painter, time: number, summon: Summon): void {
  const { x, y, skill } = summon
  const color = skillColor(skill.skillId)
  switch (skill.skillId) {
    case 'goiBao':
      painter.draw('square', x, y, 16, 11, color)
      painter.draw('diamond', x - 5, y - 8, 6, 8, color)
      painter.draw('diamond', x + 5, y - 8, 6, 8, color)
      break
    case 'goiUng':
      painter.draw('diamond', x, y, 26, 7, color, 1, Math.sin(time * 10) * 0.25)
      painter.disc(x, y, 5, COLORS.white)
      break
    case 'ongDan':
      for (let bee = 0; bee < 5; bee++) {
        const angle = time * 7 + bee * 1.26
        painter.disc(x + Math.cos(angle) * 9, y + Math.sin(angle * 1.7) * 9, 2.5, color)
      }
      break
    case 'linhMoc':
      painter.ring(x, y, skillById(skill.skillId).levels[skill.level - 1].radius, color, 0.35)
      painter.draw('square', x, y + 4, 6, 16, COLORS.trunk)
      painter.disc(x, y - 9, 11, color, 0.9)
      break
    default:
      painter.disc(x, y, 7, color)
  }
}

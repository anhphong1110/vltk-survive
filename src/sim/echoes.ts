import { perkById, type PerkId } from '../data/perks'
import { skillById } from '../data/skills'
import type { OwnedSkill } from '../rules/build'
import { countdown, type Point } from './arena'
import { announce, nearest, reach } from './behaviors/shared'
import { isRepeat, newCast, type Cast } from './cast'
import { strikeEnemy } from './combat'
import { reverseWave } from './manuals'
import { radiusScaleOf } from './variants'
import type { World } from './world'

export interface Echo {
  skill: OwnedSkill
  delay: number
  scale: number
  reverse?: boolean
}

const ECHO_INTERVAL = 0.35
const SKY_BOLT_REACH = 120

export function queueEchoes(world: World, skill: OwnedSkill): void {
  const perk = perkValue(world, 'duAm')
  if (!perk || isRepeat(skill)) return
  for (let echo = 1; echo <= perk.count; echo++) {
    world.echoes.push({ skill, delay: echo * ECHO_INTERVAL, scale: perk.scale })
  }
}

export function stepEchoes(world: World): void {
  for (const echo of world.echoes) {
    echo.delay = countdown(echo.delay)
    if (echo.delay === 0) resound(world, echo)
  }
  world.echoes = world.echoes.filter((echo) => echo.delay > 0)
}

export function callSkyBolts(world: World, skill: OwnedSkill, from: Point, cast: Cast): void {
  const perk = perkValue(world, 'danLoi')
  if (!perk || isRepeat(skill)) return
  const targets = nearest(world, from, SKY_BOLT_REACH).filter((enemy) => !enemy.dead)
  for (const enemy of targets.slice(0, perk.count)) {
    world.events.push({ type: 'skyBolt', x: enemy.x, y: enemy.y, kind: enemy.kind })
    strikeEnemy(world, enemy, { skill, cast, damage: 0, scale: perk.scale, secondary: true })
  }
}

function resound(world: World, { skill, scale, reverse }: Echo): void {
  if (reverse) return reverseWave(world, skill, scale)
  const radius = reach(world, skillById(skill.skillId).levels[skill.level - 1].radius) * radiusScaleOf(skill)
  announce(world, skill, radius, [world.hero])
  const cast = newCast()
  for (const enemy of nearest(world, world.hero, radius)) strikeEnemy(world, enemy, { skill, cast, damage: 0, scale, secondary: true })
}

function perkValue(world: World, id: PerkId) {
  const level = world.build.perks[id]
  return level ? perkById(id).values[level - 1] : null
}

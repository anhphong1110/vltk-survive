import { EFFECTS } from '../art/effects'
import { dimmed } from '../art/effects/density'
import { drawField } from '../art/effects/fields'
import { emptyFrame, type EffectFrame } from '../art/effects/frame'
import type { EffectPainter } from '../art/effects/painter'
import { skillById } from '../data/skills'
import type { Behavior } from '../data/types'
import type { SkillRank } from '../rules/form'
import type { Orbit } from '../sim/behaviors/orbit'
import type { Summon } from '../sim/behaviors/summon'
import type { Guard } from '../sim/guards'
import type { Area, Shot, World } from '../sim/world'
import { COLORS } from './colors'
import { dressFrame, headingFrom } from './effectFrame'
import type { Painter } from './painter'

const FIELD_OUTLINE = 0.45
const PULL_PERIOD = 0.5
const GUARD_GAP = 14
const GUARD_SPACING = 5

interface SkillRef {
  skillId: string
  level: SkillRank
}

export function drawSkills(painter: EffectPainter, world: World, reduceFlash: boolean): void {
  const frame = emptyFrame()
  for (const area of world.areas) {
    if (area.owner === 'hero' && area.skill) drawArea(painter, world.time, area, frame, reduceFlash)
  }
  for (const field of world.fields) drawField(field.kind === 'spark' ? painter : dimmed(painter, FIELD_OUTLINE), field, reduceFlash)
  for (const orbit of world.orbits) drawOrbit(painter, world, orbit, frame, reduceFlash)
  world.summons.forEach((summon, index) => drawSummon(painter, world, summon, index, frame, reduceFlash))
  for (const shot of world.shots) {
    if (shot.owner !== 'hero') continue
    if (shot.raw) drawNeedle(painter, shot)
    else if (shot.skill) drawShot(painter, world.time, shot, frame, reduceFlash)
  }
  world.guards.forEach((guard, index) => drawGuarding(painter, world, guard, index, frame, reduceFlash))
}

export function drawEnemyAttacks(painter: Painter, world: World): void {
  for (const area of world.areas) {
    if (area.owner === 'enemy') drawHostileArea(painter, world.time, area)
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

function drawHostileArea(painter: Painter, time: number, { x, y, radius, pull }: Area): void {
  painter.disc(x, y, radius, COLORS.danger, 0.18)
  painter.ring(x, y, radius, COLORS.danger, 0.7)
  if (pull) painter.ring(x, y, radius * (1 - (time % PULL_PERIOD) / PULL_PERIOD), COLORS.danger, 0.9)
}

function paint(painter: EffectPainter, behavior: Behavior, frame: EffectFrame, skill: SkillRef, reduceFlash: boolean): void {
  EFFECTS[behavior](painter, dressFrame(frame, skill.skillId, skill.level), reduceFlash)
}

function place(frame: EffectFrame, x: number, y: number, radius: number, age: number): void {
  frame.x = x
  frame.y = y
  frame.radius = radius
  frame.age = age
  frame.heading = 0
  frame.seed = 0
  frame.count = 1
}

function drawArea(painter: EffectPainter, time: number, area: Area, frame: EffectFrame, reduceFlash: boolean): void {
  const skill = area.skill!
  place(frame, area.x, area.y, area.radius, time)
  if (!area.follow) frame.seed = Math.round(area.x) * 31 + Math.round(area.y)
  paint(painter, skillById(skill.skillId).behavior, frame, skill, reduceFlash)
}

function drawOrbit(painter: EffectPainter, world: World, orbit: Orbit, frame: EffectFrame, reduceFlash: boolean): void {
  place(frame, world.hero.x, world.hero.y, orbit.radius, world.time)
  frame.heading = orbit.angle
  frame.count = orbit.count
  paint(painter, 'orbit', frame, orbit.skill, reduceFlash)
}

function drawSummon(painter: EffectPainter, world: World, summon: Summon, index: number, frame: EffectFrame, reduceFlash: boolean): void {
  const { skillId, level } = summon.skill
  place(frame, summon.x, summon.y, skillById(skillId).levels[level - 1].radius, world.time)
  frame.heading = headingFrom(world.hero, summon)
  frame.seed = index
  paint(painter, 'summon', frame, summon.skill, reduceFlash)
}

const NEEDLE = { gold: 0xe0a83a, core: 0xffe7a8, tail: 14, head: 4 }

function drawNeedle(painter: EffectPainter, { x, y, vx, vy }: Shot): void {
  const speed = Math.hypot(vx, vy) || 1
  const along = (distance: number) => ({ x: x + (vx / speed) * distance, y: y + (vy / speed) * distance })
  painter.line(along(-NEEDLE.tail), along(NEEDLE.head), 2, NEEDLE.gold, 0.85)
  painter.line(along(-NEEDLE.head), along(NEEDLE.head), 1, NEEDLE.core)
}

function drawShot(painter: EffectPainter, time: number, shot: Shot, frame: EffectFrame, reduceFlash: boolean): void {
  place(frame, shot.x, shot.y, shot.radius, time)
  frame.heading = Math.atan2(shot.vy, shot.vx)
  paint(painter, shot.motion === 'boomerang' ? 'boomerang' : 'projectile', frame, shot.skill!, reduceFlash)
}

function drawGuarding(painter: EffectPainter, world: World, guard: Guard, index: number, frame: EffectFrame, reduceFlash: boolean): void {
  const { x, y, radius } = world.hero
  place(frame, x, y, radius + GUARD_GAP + index * GUARD_SPACING, world.time)
  frame.count = guard.charges
  paint(painter, 'guard', frame, guard.skill, reduceFlash)
}

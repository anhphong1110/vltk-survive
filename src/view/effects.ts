import { drawStrike, STRIKE_LIFE, type Strike } from '../art/effects/lightning'
import { flashAlpha } from '../art/effects/painter'
import { drawShatter, SHATTER_LIFE, type Shatter } from '../art/effects/shatter'
import { ENEMY_ART } from '../art/enemies'
import { skillById } from '../data/skills'
import type { Point, Rect } from '../sim/arena'
import { STEP, type SimEvent } from '../sim/world'
import { LINE_WIDTH } from '../sim/telegraphs'
import { COLORS, ELEMENT_COLORS, skillColor } from './colors'
import type { Painter } from './painter'

type Effect = { color: number; age: number; life: number } & (
  | { shape: 'wave' | 'burst'; x: number; y: number; radius: number }
  | { shape: 'beam'; from: Point; to: Point; width: number }
)

type Cast = Extract<SimEvent, { type: 'cast' }>
type Death = Extract<SimEvent, { type: 'enemyDeath' }>

export interface Effects {
  add(event: SimEvent): void
  tick(): void
  drawCorpses(painter: Painter, reduceFlash: boolean): void
  draw(painter: Painter, view: Rect, reduceFlash: boolean): void
}

const MAX_EFFECTS = 120
const MAX_CORPSES = 60
const MAX_STRIKES = 6
const BOLT_HEIGHT = 130
const LIGHTNING_SKILLS = new Set(['lienLoi'])
const HAND_HEIGHT = 14
const CHEST_HEIGHT = 6

export function createEffects(): Effects {
  const effects: Effect[] = []
  const corpses: Effect[] = []
  const shatters: Shatter[] = []
  const strikes: Strike[] = []
  let casts = 0

  const push = <T>(list: T[], limit: number, item: T) => {
    if (list.length >= limit) list.shift()
    list.push(item)
  }
  const circle = (shape: 'wave' | 'burst', { x, y }: Point, radius: number, color: number, life: number) =>
    push(effects, MAX_EFFECTS, { shape, x, y, radius, color, age: 0, life })
  const beam = (from: Point, to: Point, width: number, color: number, life: number) =>
    push(effects, MAX_EFFECTS, { shape: 'beam', from: { x: from.x, y: from.y }, to: { x: to.x, y: to.y }, width, color, age: 0, life })

  const bolt = (from: Point, to: Point, color: number, bend: number) => {
    const length = Math.hypot(to.x - from.x, to.y - from.y) || 1
    const middle = {
      x: (from.x + to.x) / 2 - ((to.y - from.y) / length) * bend,
      y: (from.y + to.y) / 2 + ((to.x - from.x) / length) * bend,
    }
    beam(from, middle, 4, color, 0.22)
    beam(middle, to, 4, color, 0.22)
  }

  const lightning = ({ x, y, points, level }: Cast) =>
    push(strikes, MAX_STRIKES, {
      from: { x, y: y - HAND_HEIGHT },
      points: points.map((point) => ({ x: point.x, y: point.y - CHEST_HEIGHT })),
      level,
      age: 0,
      seed: ++casts * 1009,
    })

  const cast = (event: Cast) => {
    if (LIGHTNING_SKILLS.has(event.skillId)) return lightning(event)
    const color = skillColor(event.skillId)
    switch (skillById(event.skillId).behavior) {
      case 'nova':
        circle('wave', event, event.radius, color, 0.3)
        circle('burst', event, event.radius, color, 0.2)
        break
      case 'chain':
        event.points.forEach((point, index) => {
          bolt(event.points[index - 1] ?? event, point, color, index % 2 === 0 ? 10 : -10)
          circle('burst', point, 9, color, 0.2)
        })
        break
      case 'strike':
        for (const point of event.points) {
          bolt({ x: point.x, y: point.y - BOLT_HEIGHT }, point, color, 12)
          circle('burst', point, event.radius, color, 0.3)
        }
        break
      case 'zone':
      case 'pull':
        for (const point of event.points) circle('wave', point, event.radius, color, 0.35)
        break
      default:
        circle('burst', event, 18, color, 0.18)
    }
  }

  const death = ({ x, y, kind, element }: Death) => {
    const color = ELEMENT_COLORS[element]
    const art = ENEMY_ART[kind]
    if (art) push(shatters, MAX_CORPSES, { key: kind, shards: art.shards.length, x, y, color, age: 0, seed: ++casts * 31 })
    else push(corpses, MAX_CORPSES, { shape: 'burst', x, y, radius: 11, color, age: 0, life: 0.6 })
  }

  const age = <T extends { age: number }>(list: T[], lifeOf: (item: T) => number) => {
    let kept = 0
    for (const item of list) {
      item.age += STEP
      if (item.age < lifeOf(item)) list[kept++] = item
    }
    list.length = kept
  }

  return {
    add(event) {
      switch (event.type) {
        case 'cast':
          cast(event)
          break
        case 'attack':
          beam(event.from, event, 3, skillColor(event.skillId), 0.2)
          circle('burst', event, event.radius, skillColor(event.skillId), 0.2)
          break
        case 'explosion': {
          const color = event.skillId ? skillColor(event.skillId) : ELEMENT_COLORS.hoa
          circle('burst', event, event.radius, color, 0.3)
          circle('wave', event, event.radius, color, 0.3)
          break
        }
        case 'lineStrike': {
          const to = { x: event.x + Math.cos(event.angle) * event.length, y: event.y + Math.sin(event.angle) * event.length }
          beam(event, to, LINE_WIDTH, ELEMENT_COLORS.kim, 0.25)
          break
        }
        case 'block':
          circle('wave', event, 34, COLORS.white, 0.25)
          break
        case 'shieldHit':
          circle('wave', event, 24, ELEMENT_COLORS.tho, 0.25)
          break
        case 'heal':
          circle('wave', event, 22, COLORS.heal, 0.35)
          break
        case 'heroHit':
          circle('burst', event, 18, COLORS.danger, 0.2)
          break
        case 'enemyDeath':
          death(event)
          break
      }
    },
    tick() {
      age(effects, (effect) => effect.life)
      age(corpses, (effect) => effect.life)
      age(shatters, () => SHATTER_LIFE)
      age(strikes, () => STRIKE_LIFE)
    },
    drawCorpses(painter, reduceFlash) {
      for (const effect of corpses) drawEffect(painter, effect, reduceFlash)
      for (const shatter of shatters) drawShatter(painter, shatter, reduceFlash)
    },
    draw(painter, view, reduceFlash) {
      for (const effect of effects) drawEffect(painter, effect, reduceFlash)
      for (const strike of strikes) drawStrike(painter, strike, view, reduceFlash)
    },
  }
}

function drawEffect(painter: Painter, effect: Effect, reduceFlash: boolean): void {
  const progress = effect.age / effect.life
  const fade = 1 - progress
  if (effect.shape === 'beam') painter.line(effect.from, effect.to, effect.width, effect.color, fade)
  else if (effect.shape === 'wave') painter.ring(effect.x, effect.y, effect.radius * (0.3 + 0.7 * progress), effect.color, fade)
  else painter.disc(effect.x, effect.y, effect.radius, effect.color, flashAlpha(0.45 * fade, reduceFlash))
}

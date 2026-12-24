import { skillById } from '../data/skills'
import type { Point } from '../sim/arena'
import { STEP, type SimEvent } from '../sim/world'
import { COLORS, ELEMENT_COLORS, skillColor } from './colors'
import type { Painter } from './painter'

type Effect = { color: number; age: number; life: number } & (
  | { shape: 'wave' | 'burst'; x: number; y: number; radius: number }
  | { shape: 'beam'; from: Point; to: Point; width: number }
)

type Cast = Extract<SimEvent, { type: 'cast' }>

export interface Effects {
  add(event: SimEvent): void
  tick(): void
  drawCorpses(painter: Painter): void
  draw(painter: Painter): void
  clear(): void
}

const MAX_EFFECTS = 120
const MAX_CORPSES = 60
const BOLT_HEIGHT = 130

export function createEffects(): Effects {
  const effects: Effect[] = []
  const corpses: Effect[] = []

  const push = (list: Effect[], limit: number, effect: Effect) => {
    if (list.length >= limit) list.shift()
    list.push(effect)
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

  const cast = (event: Cast) => {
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

  const age = (list: Effect[]) => {
    let kept = 0
    for (const effect of list) {
      effect.age += STEP
      if (effect.age < effect.life) list[kept++] = effect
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
        case 'enemyDeath': {
          const { x, y } = event
          push(corpses, MAX_CORPSES, { shape: 'burst', x, y, radius: 11, color: ELEMENT_COLORS[event.element], age: 0, life: 0.6 })
          break
        }
      }
    },
    tick() {
      age(effects)
      age(corpses)
    },
    drawCorpses(painter) {
      for (const effect of corpses) drawEffect(painter, effect)
    },
    draw(painter) {
      for (const effect of effects) drawEffect(painter, effect)
    },
    clear() {
      effects.length = 0
      corpses.length = 0
    },
  }
}

function drawEffect(painter: Painter, effect: Effect): void {
  const progress = effect.age / effect.life
  const fade = 1 - progress
  if (effect.shape === 'beam') painter.line(effect.from, effect.to, effect.width, effect.color, fade)
  else if (effect.shape === 'wave') painter.ring(effect.x, effect.y, effect.radius * (0.3 + 0.7 * progress), effect.color, fade)
  else painter.disc(effect.x, effect.y, effect.radius, effect.color, 0.45 * fade)
}

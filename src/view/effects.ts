import { BLAST_LIFE, MARK_LIFE, drawCastMark, drawExplosion, drawFlashRing, drawSlash } from '../art/effects/blast'
import { AURA_COLORS } from '../art/effects/buffAura'
import { CAST_ART, drawBlock, drawPounce } from '../art/effects'
import { dimmed } from '../art/effects/density'
import { emptyFrame, type EffectArt, type EffectFrame } from '../art/effects/frame'
import { BLOCK_LIFE } from '../art/effects/guard'
import type { EffectPainter } from '../art/effects/painter'
import { drawFall, FALL_LIFE, type Fall } from '../art/effects/fall'
import { ARC_LIFE, drawArc } from '../art/effects/sparks'
import { POUNCE_LIFE } from '../art/effects/summon'
import { drawSkyStrike, SKY_STRIKE_LIFE, TALISMAN_FALL } from '../art/effects/talisman'
import { WAVE_ART } from '../art/effects/waves'
import { foeKey } from '../art/figures/foes'
import type { Figure } from '../art/figures/types'
import { SCARF_COLORS, tintOf } from '../art/palette'
import { BOSS_STATS, isBoss } from '../data/bosses'
import { ENEMIES } from '../data/enemies'
import { skillById } from '../data/skills'
import { formOf } from '../rules/form'
import type { Point, Rect } from '../sim/arena'
import { BURST_FORM, BURST_RADIUS } from '../sim/blasts'
import { LINE_WIDTH } from '../sim/telegraphs'
import { STEP, type SimEvent, type Target } from '../sim/world'
import { chestOf } from './anchors'
import { COLORS, ELEMENT_COLORS } from './colors'
import { dressFrame, headingFrom } from './effectFrame'
import { foeFigure } from './sprites'

type Cast = Extract<SimEvent, { type: 'cast' }>
type Death = Extract<SimEvent, { type: 'enemyDeath' }>
type Explosion = Extract<SimEvent, { type: 'explosion' }>
type Block = Extract<SimEvent, { type: 'block' }>
type LineStrike = Extract<SimEvent, { type: 'lineStrike' }>
type Arc = Extract<SimEvent, { type: 'arc' }>

interface Playing {
  draw: EffectArt
  frame: EffectFrame
  life: number
  share: number
  particles?: number
}

export interface EffectContext {
  tip?: Point
  twin?: number
  delay?: number
}

export interface Effects {
  add(event: SimEvent, hero: Point, context?: EffectContext): void
  tick(): void
  drawCorpses(painter: EffectPainter, reduceFlash: boolean, lean?: boolean): void
  draw(painter: EffectPainter, view: Rect, reduceFlash: boolean, lean?: boolean, particles?: number): void
  drawHostile(painter: EffectPainter, reduceFlash: boolean): void
}

const MAX_CASTS = 20
const MAX_BLASTS = 32
const MAX_MARKS = 24
const MAX_HOSTILE = 16
const MAX_CORPSES = 60
const MAX_STRIKES = 6
const BLOCK_RADIUS = 34
const BUFF_RADIUS = 30
const SKY_BOLT_HEIGHT = 200
const UNDERLAY = 0.2
const PAINTED_BY_SHEETS: readonly string[] = ['skyBolt', 'talisman', 'drum']

function push<T>(list: T[], limit: number, item: T): void {
  if (list.length >= limit) list.shift()
  list.push(item)
}

function advance<T>(list: T[], alive: (item: T) => boolean): void {
  let kept = 0
  for (const item of list) {
    if (alive(item)) list[kept++] = item
  }
  list.length = kept
}

function paint(painter: EffectPainter, list: Playing[], reduceFlash: boolean): void {
  for (const { draw, frame, share } of list) {
    if (frame.age >= 0) draw(dimmed(painter, share), frame, reduceFlash)
  }
}

const bodyRadius = (kind: Death['kind']) => (isBoss(kind) ? BOSS_STATS[kind] : ENEMIES[kind]).radius

function litRadius({ kind }: Target, level: Cast['level']): number {
  if (!kind) return 0
  return formOf(level) >= BURST_FORM ? BURST_RADIUS : bodyRadius(kind)
}

export function createEffects(heroFigure: Figure): Effects {
  const casts: Playing[] = []
  const lightnings: Playing[] = []
  const skyBolts: Playing[] = []
  const blasts: Playing[] = []
  const marks: Playing[] = []
  const hostile: Playing[] = []
  const falls: Fall[] = []
  let seeds = 0

  const frameAt = ({ x, y }: Point, radius: number, color: number): EffectFrame =>
    Object.assign(emptyFrame(), { x, y, radius, color, seed: ++seeds * 1009 })

  const play = (list: Playing[], limit: number, draw: EffectArt, frame: EffectFrame, life: number) =>
    push(list, limit, { draw, frame, life, share: PAINTED_BY_SHEETS.includes(frame.glyph) ? UNDERLAY : 1 })

  const atChest = (target: Target): Point => chestOf(target, heroFigure)

  const cast = (event: Cast, hero: Point, { tip, delay = 0 }: EffectContext) => {
    const { behavior } = skillById(event.skillId)
    const { draw: baseDraw, life } = CAST_ART[behavior]
    const draw = (event.variant && WAVE_ART[event.variant]) ?? baseDraw
    const strikesBodies = behavior === 'chain'
    const fromHero = event.x === hero.x && event.y === hero.y
    const origin = strikesBodies ? (fromHero && tip) || atChest(event) : event
    const frame = dressFrame(frameAt(origin, event.radius, 0), event.skillId, event.level, event.variant)
    frame.age = -delay
    frame.points = strikesBodies ? event.points.map(atChest) : event.points
    frame.missed = behavior === 'chain' && event.points.length === 1 && !event.points[0].kind
    if (strikesBodies) frame.lit = event.points.map((point) => litRadius(point, event.level))
    if (strikesBodies && frame.glyph === 'skyBolt') play(lightnings, MAX_STRIKES, draw, frame, life)
    else if (draw === drawCastMark) play(marks, MAX_MARKS, draw, frame, life)
    else play(casts, MAX_CASTS, draw, frame, life)
  }

  const explosion = (event: Explosion) => {
    const color = event.hostile ? COLORS.danger : ELEMENT_COLORS.hoa
    const frame = frameAt(event, event.radius, color)
    if (event.skillId) dressFrame(frame, event.skillId, event.level)
    if (frame.glyph === 'talisman') frame.age = -TALISMAN_FALL
    if (event.hostile) play(hostile, MAX_HOSTILE, drawExplosion, frame, BLAST_LIFE)
    else play(blasts, MAX_BLASTS, drawExplosion, frame, BLAST_LIFE)
  }

  const block = (event: Block) => {
    const pushes = formOf(event.level) >= 3 && skillById(event.skillId).level3Effect === 'knockback'
    const radius = pushes ? event.radius : BLOCK_RADIUS
    play(blasts, MAX_BLASTS, drawBlock, dressFrame(frameAt(event, radius, 0), event.skillId, event.level), BLOCK_LIFE)
  }

  const flashRing = (at: Point, radius: number, color: number) =>
    play(marks, MAX_MARKS, drawFlashRing, frameAt(at, radius, color), MARK_LIFE)

  const skyBolt = (target: Target) => {
    const { x, y } = atChest(target)
    const frame = frameAt({ x, y: y - SKY_BOLT_HEIGHT }, 0, 0)
    frame.glyph = 'skyBolt'
    frame.points = [{ x, y }]
    frame.age = -TALISMAN_FALL
    play(skyBolts, MAX_STRIKES, drawSkyStrike, frame, SKY_STRIKE_LIFE)
  }

  const arc = (event: Arc) => {
    const frame = frameAt(atChest(event), 0, 0)
    frame.points = event.points.map(atChest)
    play(marks, MAX_MARKS, drawArc, frame, ARC_LIFE)
  }

  const lineStrike = ({ x, y, angle, length }: LineStrike) => {
    const from = { x, y }
    const to = { x: x + Math.cos(angle) * length, y: y + Math.sin(angle) * length }
    const slash: EffectArt = (painter, frame, reduceFlash) => drawSlash(painter, from, to, LINE_WIDTH, frame, reduceFlash)
    play(hostile, MAX_HOSTILE, slash, frameAt(from, length, ELEMENT_COLORS.kim), MARK_LIFE)
  }

  const death = ({ x, y, kind, element }: Death, hero: Point, twin: number) => {
    const { feet, tall } = foeFigure(kind)
    push(falls, MAX_CORPSES, {
      key: foeKey(kind, twin),
      x,
      y: y + feet,
      flip: x > hero.x,
      scarf: tintOf(SCARF_COLORS[element]),
      tall,
      color: ELEMENT_COLORS[element],
      age: 0,
    })
  }

  return {
    add(event, hero, context = {}) {
      switch (event.type) {
        case 'cast':
          cast(event, hero, context)
          break
        case 'attack': {
          const frame = dressFrame(frameAt(event, event.radius, 0), event.skillId, event.level)
          frame.points = [event.from]
          frame.heading = headingFrom(hero, event)
          play(blasts, MAX_BLASTS, drawPounce, frame, POUNCE_LIFE)
          break
        }
        case 'explosion':
          explosion(event)
          break
        case 'lineStrike':
          lineStrike(event)
          break
        case 'block':
          block(event)
          break
        case 'shieldHit':
          flashRing(event, 24, ELEMENT_COLORS.tho)
          break
        case 'heal':
          flashRing(event, 22, COLORS.heal)
          break
        case 'heroHit':
          flashRing(event, 22, COLORS.danger)
          break
        case 'enemyDeath':
          death(event, hero, context.twin ?? 0)
          break
        case 'buff':
          flashRing(event, BUFF_RADIUS, AURA_COLORS[event.id])
          break
        case 'skyBolt':
          skyBolt(event)
          break
        case 'arc':
          arc(event)
          break
      }
    },
    tick() {
      for (const list of [casts, lightnings, skyBolts, blasts, marks, hostile]) {
        advance(list, ({ frame, life }) => (frame.age += STEP) < life)
      }
      advance(falls, (fall) => (fall.age += STEP) < FALL_LIFE)
    },
    drawCorpses(painter, reduceFlash, lean) {
      for (const fall of falls) drawFall(painter, fall, reduceFlash, lean)
    },
    draw(painter, view, reduceFlash, lean = false, particles = 1) {
      for (const list of [casts, blasts, marks, lightnings, skyBolts]) {
        for (const playing of list) {
          playing.particles ??= particles
          Object.assign(playing.frame, { view, lean, particles: playing.particles })
        }
        paint(painter, list, reduceFlash)
      }
    },
    drawHostile(painter, reduceFlash) {
      paint(painter, hostile, reduceFlash)
    },
  }
}

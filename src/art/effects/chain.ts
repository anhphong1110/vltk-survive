import type { Point } from '../../sim/arena'
import { TURN, circle, glow, highlight, isCrowded, type EffectArt, type EffectFrame } from './frame'
import { drawBurstLayer, drawTrait } from './layers'
import { drawStrike, STRIKE_LIFE } from './lightning'
import { flashAlpha, type EffectPainter } from './painter'

export const CHAIN_LIFE = STRIKE_LIFE

const HOP_DELAY = 0.03
const FLIGHT = 0.09
const ARC_STEPS = 4
const CROWDED_ARC_STEPS = 3
const SPLASH = 16
const HAND_HEIGHT = 14
const CHEST_HEIGHT = 6

export const drawChain: EffectArt = (painter, frame, reduceFlash) => {
  if (frame.glyph === 'skyBolt') return drawLightning(painter, frame, reduceFlash)
  frame.points.forEach((point, index) => {
    const age = frame.age - index * HOP_DELAY
    if (age < 0) return
    const from = frame.points[index - 1] ?? frame
    drawHop(painter, frame, from, point, age, reduceFlash)
    drawSplash(painter, { ...frame, x: point.x, y: point.y, radius: SPLASH + frame.level, age }, reduceFlash)
  })
}

function drawLightning(painter: EffectPainter, { x, y, points, level, age, seed, view, lean }: EffectFrame, reduceFlash: boolean): void {
  const chest = points.map((point) => ({ x: point.x, y: point.y - CHEST_HEIGHT }))
  drawStrike(painter, { from: { x, y: y - HAND_HEIGHT }, points: chest, level, age, seed, lean }, view, reduceFlash)
}

function drawHop(painter: EffectPainter, frame: EffectFrame, from: Point, to: Point, age: number, reduceFlash: boolean): void {
  const { color, glyph, level } = frame
  const fade = Math.max(0, 1 - age / CHAIN_LIFE)
  const lift = Math.min(30, Math.hypot(to.x - from.x, to.y - from.y) * 0.25)
  const at = (share: number) => ({ x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share - Math.sin(share * Math.PI) * lift })
  let previous = at(0)
  const steps = isCrowded(frame) ? CROWDED_ARC_STEPS : ARC_STEPS
  for (let step = 1; step <= steps; step++) {
    const next = at(step / steps)
    painter.line(previous, next, level >= 2 ? 4 : 2.5, highlight(color), flashAlpha(0.7 * fade, reduceFlash))
    previous = next
  }
  const travelled = Math.min(1, age / FLIGHT)
  const head = at(travelled)
  painter.draw(glyph, head.x, head.y, 14, 14, color, fade, Math.atan2(to.y - from.y, to.x - from.x))
  if (level < 2) return
  const echo = at(travelled * 0.7)
  painter.draw(glyph, echo.x, echo.y, 9, 9, color, fade * 0.8)
}

function drawSplash(painter: EffectPainter, frame: EffectFrame, reduceFlash: boolean): void {
  const { x, y, radius, color, age, glyph, level } = frame
  const fade = Math.max(0, 1 - age / CHAIN_LIFE)
  const grow = radius * (0.4 + 0.6 * Math.min(1, age / FLIGHT))
  glow(painter, x, y, radius * 2, color, 0.7 * fade, reduceFlash)
  circle(painter, 'ring', x, y, grow, color, flashAlpha(fade, reduceFlash))
  const beads = (level >= 2 ? 5 : 3) - (isCrowded(frame) ? 2 : 0)
  for (let bead = 0; bead < beads; bead++) {
    const angle = (bead / beads) * TURN + 0.6
    painter.draw(glyph, x + Math.cos(angle) * (grow - 4), y + Math.sin(angle) * (grow - 4), 8, 8, color, fade, angle)
  }
  drawTrait(painter, frame, reduceFlash)
  drawBurstLayer(painter, frame, reduceFlash)
}

import type { Point } from '../../src/sim/arena'
import type { Anchors, Cue, Part } from './effects'
import { drawShots, drawWarnings } from './hazards'
import { FEET_BELOW_CENTER } from './hero'
import { drawBeats, type Beat, type Spell } from './spells'
import type { Images } from './stage'

export type Layer = 'ground' | 'air'

export const MOTIFS = ['talisman', 'drum', 'leaf', 'dust', 'spark', 'shield', 'wave', 'charge'] as const
export type Motif = (typeof MOTIFS)[number]

const CELL = 256
const CHEST = 20
const HIP = 15 + FEET_BELOW_CENTER
const GLOW = 28
const GOLD = '232, 184, 74'

export function drawMotif(
  ctx: CanvasRenderingContext2D,
  images: Images,
  motif: Motif,
  at: Point,
  size: number,
  alpha = 1,
  turn = 0,
) {
  const sheet = images['effects.png']
  if (!sheet || alpha <= 0) return
  const index = MOTIFS.indexOf(motif)
  ctx.save()
  ctx.globalAlpha *= Math.min(1, alpha)
  ctx.translate(at.x, at.y)
  ctx.rotate(turn)
  const [sx, sy] = [(index % 4) * CELL, Math.floor(index / 4) * CELL]
  ctx.drawImage(sheet, sx, sy, CELL, CELL, -size / 2, -size / 2, size, size)
  ctx.restore()
}

function circle(ctx: CanvasRenderingContext2D, at: Point, radius: number, alpha: number, width: number) {
  ctx.strokeStyle = `rgba(${GOLD}, ${alpha})`
  ctx.lineWidth = width
  ctx.beginPath()
  ctx.arc(at.x, at.y, radius, 0, Math.PI * 2)
  ctx.stroke()
}

function arrowLine(ctx: CanvasRenderingContext2D, from: Point, to: Point, progress: number) {
  const tip = { x: from.x + (to.x - from.x) * progress, y: from.y + (to.y - from.y) * progress }
  const angle = Math.atan2(to.y - from.y, to.x - from.x)
  ctx.strokeStyle = `rgba(${GOLD}, 0.9)`
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(from.x, from.y)
  ctx.lineTo(tip.x, tip.y)
  for (const side of [2.5, -2.5]) {
    ctx.moveTo(tip.x, tip.y)
    ctx.lineTo(tip.x + Math.cos(angle + side) * 8, tip.y + Math.sin(angle + side) * 8)
  }
  ctx.stroke()
}

const raised = (at: Point, by: number) => ({ x: at.x, y: at.y - by })

interface Brush {
  ctx: CanvasRenderingContext2D
  images: Images
  spell: Spell
  time: number
}

function beat(brush: Brush, spell: Spell, kind: Beat['kind'], from: Point, to: Point) {
  drawBeats(brush.ctx, brush.images['pilot/casts.png'], spell, [{ kind, from, to }])
}

type Painter = (brush: Brush, part: Part, progress: number) => void

const GROUND: Record<string, Painter> = {
  ring: ({ ctx, images }, { to, size }, p) => {
    const reach = size * Math.min(1, p * 1.6)
    drawMotif(ctx, images, 'wave', to, reach * 2.2, 0.85 * (1 - p))
    circle(ctx, to, reach, 1 - p * 0.6, 3)
  },
  echo: ({ ctx }, { to, size }, p) => circle(ctx, to, size * Math.min(1, p * 1.6), 0.8 * (1 - p), 2),
  zone: ({ ctx, images, time }, { to, size }, p) => {
    drawMotif(ctx, images, 'wave', to, size * 2.2, 0.35 * (1 - p * 0.6), time * 0.6)
    circle(ctx, to, size, 0.75, 1.5)
  },
}

const AIR: Record<string, Painter> = {
  cast: (brush, { from }) => beat(brush, brush.spell, 'start', from, from),
  path: (brush, { from, to, follow }) =>
    beat(brush, 'lienLoi', 'bolt', follow ? from : raised(from, CHEST), raised(to, CHEST)),
  sky: (brush, { from, to }) => beat(brush, 'thienKiep', 'bolt', from, to),
  bolt: (brush, { from, to }) => {
    beat(brush, 'lienLoi', 'bolt', raised(from, CHEST), raised(to, CHEST))
    beat(brush, 'lienLoi', 'impact', from, raised(to, CHEST))
  },
  hit: (brush, { to, size }, p) => {
    const at = brush.spell === 'thienKiep' ? to : raised(to, CHEST)
    beat(brush, brush.spell, 'impact', at, at)
    if (size > 0) drawMotif(brush.ctx, brush.images, 'wave', to, size * 2, 1 - p)
  },
  mark: ({ ctx, images, time }, { to }, p) => {
    const at = raised(to, 52)
    drawMotif(ctx, images, 'spark', at, 24, 1 - p * 0.4, time * 4)
    circle(ctx, at, 9, 0.9, 1.5)
  },
  talisman: ({ ctx, images }, { to }, p) =>
    drawMotif(ctx, images, 'talisman', raised(to, 12 + 40 * (1 - Math.min(1, p * 3))), 34),
  dust: ({ ctx, images }, { to, size }, p) => drawMotif(ctx, images, 'dust', to, size * (0.7 + p * 0.6), 1 - p),
  push: ({ ctx }, { from, to }, p) => arrowLine(ctx, from, to, p),
  pull: ({ ctx }, { from, to }, p) => arrowLine(ctx, from, to, p),
  shield: ({ ctx, images }, { to }, p) => drawMotif(ctx, images, 'shield', raised(to, HIP), 70, 0.9 * (1 - p * p)),
  charge: ({ ctx, images, time }, { to }, p) =>
    drawMotif(ctx, images, 'charge', raised(to, HIP), 40 + 50 * p, 1 - p * p, time * 3),
  drum: ({ ctx, images }, { to }, p) =>
    drawMotif(ctx, images, 'drum', raised(to, 62), 40 + 8 * Math.abs(Math.sin(p * Math.PI * 4)), 1 - p * p),
  trait: ({ ctx, images }, { to }, p) => drawMotif(ctx, images, 'spark', raised(to, CHEST), 34 + 26 * p, 1 - p, p * 2),
  burst: ({ ctx, images }, { to }, p) => drawMotif(ctx, images, 'wave', to, 60 + 80 * p, 1 - p),
  spark: ({ ctx, images }, { to }, p) => drawMotif(ctx, images, 'spark', raised(to, CHEST), 26, 1 - p),
  leaf: ({ ctx, images }, { to }, p) => {
    for (let i = 0; i < 4; i++) {
      const angle = i * 1.7 + p * 2
      const at = { x: to.x + Math.cos(angle) * (18 + 34 * p), y: to.y - HIP + Math.sin(angle) * (10 + 18 * p) }
      drawMotif(ctx, images, 'leaf', at, 14, 1 - p, angle * 2)
    }
  },
  flash: ({ ctx, spell }, { to, follow }) => {
    const at = follow || spell === 'thienKiep' ? to : raised(to, CHEST)
    const glow = ctx.createRadialGradient(at.x, at.y, 0, at.x, at.y, GLOW)
    glow.addColorStop(0, 'rgba(255, 226, 150, 0.5)')
    glow.addColorStop(1, 'rgba(255, 226, 150, 0)')
    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(at.x, at.y, GLOW, 0, Math.PI * 2)
    ctx.fill()
  },
}

function anchored(part: Part, live: Anchors | undefined): Part {
  if (!part.follow || !live) return part
  const from = live[part.follow]
  return { ...part, from, to: part.from === part.to ? from : part.to }
}

export function drawEffect(
  ctx: CanvasRenderingContext2D,
  images: Images,
  cue: Cue,
  parts: readonly Part[],
  time: number,
  layer: Layer,
  live?: Anchors,
) {
  const brush: Brush = { ctx, images, time, spell: cue.id === 'thienKiep' ? 'thienKiep' : 'lienLoi' }
  const painters = layer === 'ground' ? GROUND : AIR
  for (const planned of parts) {
    const part = anchored(planned, live)
    if (layer === 'air' && part.key === 'arrow') drawShots(ctx, cue.hazards?.shots ?? [])
    if (layer === 'air' && part.key === 'warning') drawWarnings(ctx, cue.hazards?.warnings ?? [])
    const age = time - part.delay
    if (age >= 0 && age < part.length) painters[part.key.split('/')[0]!]?.(brush, part, age / part.length)
  }
}

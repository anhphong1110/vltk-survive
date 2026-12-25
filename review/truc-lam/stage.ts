import { SCARF_COLORS } from '../../src/art/palette'
import { ARENA, clamp, viewRect, type Point } from '../../src/sim/arena'

export type Stage = number | 'practice'
export type Images = Record<string, HTMLImageElement>

const RAIN_STAGE = 5
const MAX_STEP = 0.05
const CELL = 160
const FEET = { x: 80, y: 152 }
const FOE_FPS = 10
const RUN_FRAMES = 6
const HERO_CLEAR = 64
const KINDS = [
  { row: 0, size: 56, shadow: 13 },
  { row: 1, size: 56, shadow: 16 },
  { row: 2, size: 56, shadow: 13 },
  { row: 3, size: 76, shadow: 22 },
] as const
const KIND_CYCLE = [0, 0, 1, 2, 0, 1, 2]
const ALLY_OFFSETS = [
  { x: -44, y: 18 },
  { x: 46, y: 22 },
]
const ALLY_SCARF = '#f3e39a'
const COLORS = Object.values(SCARF_COLORS)
const CENTER = { x: ARENA.w / 2, y: ARENA.h / 2 }

export const weather = (stage: Stage): 'day' | 'rain' => (stage === RAIN_STAGE ? 'rain' : 'day')

export const tick = (seconds: number, delta: number, paused: boolean): number =>
  paused ? seconds : seconds + clamp(delta, 0, MAX_STEP)

export function crowd(count: number): Point[] {
  const view = viewRect(CENTER)
  const points: Point[] = []
  for (let n = 1; points.length < count; n++) {
    const p = {
      x: view.x + 24 + ((n * 0.7548776662) % 1) * (view.w - 48),
      y: view.y + 56 + ((n * 0.5698402909) % 1) * (view.h - 72),
    }
    if (Math.hypot(p.x - CENTER.x, p.y - CENTER.y) >= HERO_CLEAR) points.push(p)
  }
  return points.sort((a, b) => a.y - b.y)
}

export function drawGround(ctx: CanvasRenderingContext2D, images: Images, stage: Stage, time: number, lean: boolean) {
  const rain = weather(stage) === 'rain'
  const backdrop = images[rain ? 'stage/night.webp' : 'stage/day.webp']
  if (backdrop) ctx.drawImage(backdrop, 0, 0, ARENA.w, ARENA.h)
  else {
    ctx.fillStyle = rain ? '#1c2a35' : '#8a8a62'
    ctx.fillRect(0, 0, ARENA.w, ARENA.h)
  }
  if (rain) drawRain(ctx, time, lean ? 90 : 260)
}

function drawRain(ctx: CanvasRenderingContext2D, time: number, drops: number) {
  ctx.strokeStyle = 'rgba(175, 205, 230, 0.34)'
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let i = 1; i <= drops; i++) {
    const speed = 380 + (i % 5) * 30
    const y = (((i * 0.618034) % 1) * ARENA.h + time * speed) % ARENA.h
    const x = ((((i * 0.7548776) % 1) * ARENA.w - time * speed * 0.22) % ARENA.w + ARENA.w) % ARENA.w
    ctx.moveTo(x, y)
    ctx.lineTo(x - 3, y + 11)
  }
  ctx.stroke()
}

const tinted = new WeakMap<HTMLImageElement, Map<string, HTMLCanvasElement>>()

function tint(mask: HTMLImageElement, color: string): HTMLCanvasElement {
  const byColor = tinted.get(mask) ?? new Map<string, HTMLCanvasElement>()
  tinted.set(mask, byColor)
  let sheet = byColor.get(color)
  if (!sheet) {
    sheet = document.createElement('canvas')
    sheet.width = mask.naturalWidth
    sheet.height = mask.naturalHeight
    const paint = sheet.getContext('2d')!
    paint.drawImage(mask, 0, 0)
    paint.globalCompositeOperation = 'source-in'
    paint.fillStyle = color
    paint.fillRect(0, 0, sheet.width, sheet.height)
    byColor.set(color, sheet)
  }
  return sheet
}

interface Creature {
  at: Point
  kind: number
  size: number
  scarf: string
  frame: number
  ally: boolean
}

function drawCreature(ctx: CanvasRenderingContext2D, images: Images, c: Creature, toward: Point) {
  const { row, shadow } = KINDS[c.kind]!
  ctx.save()
  ctx.translate(c.at.x, c.at.y)
  ctx.fillStyle = 'rgba(10, 14, 8, 0.3)'
  ctx.beginPath()
  ctx.ellipse(0, 0, shadow, shadow * 0.36, 0, 0, Math.PI * 2)
  ctx.fill()
  if (c.ally) {
    ctx.strokeStyle = '#6cf08a'
    ctx.lineWidth = 1.5
    ctx.stroke()
  }
  if (c.at.x > toward.x) ctx.scale(-1, 1)
  const scale = c.size / CELL
  const foes = images['stage/foes.png']
  const accents = images['stage/accents.png']
  const sx = c.frame * CELL
  const sy = row * CELL
  const [dx, dy] = [-FEET.x * scale, -FEET.y * scale]
  if (foes) ctx.drawImage(foes, sx, sy, CELL, CELL, dx, dy, c.size, c.size)
  if (accents) ctx.drawImage(tint(accents, c.scarf), sx, sy, CELL, CELL, dx, dy, c.size, c.size)
  ctx.restore()
}

export const bossIndex = (count: number) => Math.floor(count * 0.3)

export function drawCreatures(
  ctx: CanvasRenderingContext2D,
  images: Images,
  time: number,
  targets: readonly Point[],
  toward: Point,
  inBand: (at: Point) => boolean = () => true,
) {
  const bossAt = bossIndex(targets.length)
  const beat = Math.floor(time * FOE_FPS)
  const foes = targets.map((at, i): Creature => {
    const kind = i === bossAt ? 3 : KIND_CYCLE[i % KIND_CYCLE.length]!
    return {
      at,
      kind,
      size: KINDS[kind]!.size,
      scarf: COLORS[i % COLORS.length]!,
      frame: (beat + i) % RUN_FRAMES,
      ally: false,
    }
  })
  const allies = ALLY_OFFSETS.map((offset, i): Creature => ({
    at: { x: toward.x + offset.x, y: toward.y + offset.y },
    kind: 0,
    size: KINDS[0].size * 0.8,
    scarf: ALLY_SCARF,
    frame: (beat + i * 3) % RUN_FRAMES,
    ally: true,
  }))
  const shown = [...foes, ...allies].filter(c => inBand(c.at)).sort((a, b) => a.at.y - b.at.y)
  for (const c of shown) drawCreature(ctx, images, c, toward)
}

export function drawStage(
  ctx: CanvasRenderingContext2D,
  images: Images,
  stage: Stage,
  time: number,
  targets: Point[],
  lean: boolean,
) {
  drawGround(ctx, images, stage, time, lean)
  drawCreatures(ctx, images, time, targets, CENTER)
}

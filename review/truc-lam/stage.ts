import { SCARF_COLORS } from '../../src/art/palette'
import { ARENA, clamp, viewRect, type Point } from '../../src/sim/arena'
import { waveDef, type SceneId } from '../../src/data/waves'
import { ALLY_SCARF, drawFigure, foeCell, RUN_FRAMES, type Figure, type FoeKey } from './foes'

export type Stage = number | 'practice'
export type Images = Record<string, HTMLImageElement>
export type SceneKey = 'day' | 'rain' | 'town' | 'snow'

const RAIN_STAGE = 5
const MAX_STEP = 0.05
export const FOE_FPS = 10
const HERO_CLEAR = 64
const BOSS_KIND: FoeKey = 'traiChu'
const KIND_CYCLE: readonly FoeKey[] = ['thoPhi', 'thoPhi', 'soi', 'cungThu', 'thoPhi', 'soi', 'cungThu']
export const ALLY_OFFSETS: readonly Point[] = [
  { x: -44, y: 18 },
  { x: 46, y: 22 },
]
const COLORS = Object.values(SCARF_COLORS)
const CENTER = { x: ARENA.w / 2, y: ARENA.h / 2 }
const REGIONS: Record<SceneId, SceneKey> = { trucLam: 'day', coTran: 'town', tuyetSon: 'snow' }
export const BACKDROPS: Record<SceneKey, { image: string; base: string }> = {
  day: { image: 'stage/day.webp', base: '#8a8a62' },
  rain: { image: 'stage/night.webp', base: '#1c2a35' },
  town: { image: 'stage/town.webp', base: '#6d6256' },
  snow: { image: 'stage/snow.webp', base: '#41505e' },
}

export function sceneKey(stage: Stage): SceneKey {
  if (stage === RAIN_STAGE) return 'rain'
  return stage === 'practice' ? 'day' : REGIONS[waveDef(stage).scene]
}

export const weather = (stage: Stage): 'day' | 'rain' => (sceneKey(stage) === 'rain' ? 'rain' : 'day')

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
  const key = sceneKey(stage)
  const { image, base } = BACKDROPS[key]
  const backdrop = images[image]
  if (backdrop) ctx.drawImage(backdrop, 0, 0, ARENA.w, ARENA.h)
  else {
    ctx.fillStyle = base
    ctx.fillRect(0, 0, ARENA.w, ARENA.h)
  }
  if (key === 'rain') drawRain(ctx, time, lean ? 90 : 260)
  if (key === 'snow') drawSnow(ctx, time, lean ? 60 : 180)
}

function drifting(i: number, time: number, speed: number, wind: number): Point {
  const x = (((i * 0.7548776) % 1) * ARENA.w - time * speed * wind) % ARENA.w
  return { x: (x + ARENA.w) % ARENA.w, y: (((i * 0.618034) % 1) * ARENA.h + time * speed) % ARENA.h }
}

function drawRain(ctx: CanvasRenderingContext2D, time: number, drops: number) {
  ctx.strokeStyle = 'rgba(175, 205, 230, 0.34)'
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let i = 1; i <= drops; i++) {
    const { x, y } = drifting(i, time, 380 + (i % 5) * 30, 0.22)
    ctx.moveTo(x, y)
    ctx.lineTo(x - 3, y + 11)
  }
  ctx.stroke()
}

function drawSnow(ctx: CanvasRenderingContext2D, time: number, flakes: number) {
  ctx.fillStyle = 'rgba(232, 240, 246, 0.6)'
  ctx.beginPath()
  for (let i = 1; i <= flakes; i++) {
    const { x, y } = drifting(i, time, 26 + (i % 4) * 9, 0.4)
    ctx.moveTo(x + 1.6, y)
    ctx.arc(x, y, 1 + (i % 3) * 0.3, 0, Math.PI * 2)
  }
  ctx.fill()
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
  const foes = targets.map((at, i): Figure => ({
    at,
    key: i === bossAt ? BOSS_KIND : KIND_CYCLE[i % KIND_CYCLE.length]!,
    scarf: COLORS[i % COLORS.length]!,
    frame: (beat + i) % RUN_FRAMES,
  }))
  const allies = ALLY_OFFSETS.map((offset, i): Figure => ({
    at: { x: toward.x + offset.x, y: toward.y + offset.y },
    key: 'thoPhi',
    size: foeCell('thoPhi').size * 0.8,
    scarf: ALLY_SCARF,
    frame: (beat + i * 3) % RUN_FRAMES,
    ally: true,
  }))
  const shown = [...foes, ...allies].filter(f => inBand(f.at)).sort((a, b) => a.at.y - b.at.y)
  for (const figure of shown) drawFigure(ctx, images, figure, toward)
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

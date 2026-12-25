import type { Point } from '../../src/sim/arena'
import { drawHero, FEET_BELOW_CENTER, type Pose } from './hero'
import { angleOf, type Dir } from './motion'
import { beats, drawBeats, SPELL_NAMES, type Spell } from './spells'
import { bossIndex, drawCreatures, drawGround, type Images, type Stage } from './stage'

export interface Scene {
  stage: Stage
  time: number
  lean: boolean
  foes: readonly Point[]
  hero: Point
  pose: Pose
  travel: Dir | null
  spell: Spell
  locked: readonly Point[]
  since: number
  labels: boolean
  threats: boolean
}

export interface Camera extends Point {
  w: number
  h: number
}

export const cameraAround = (at: Point, w: number, h: number): Camera => ({ x: at.x - w / 2, y: at.y - h / 2, w, h })
export const behindHero = (at: Point, hero: Point) => at.y <= hero.y + FEET_BELOW_CENTER

function drawThreats(ctx: CanvasRenderingContext2D, hero: Point, time: number) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 8)
  ctx.fillStyle = `rgba(232, 52, 32, ${0.16 + pulse * 0.14})`
  ctx.strokeStyle = '#ff6a4a'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.ellipse(hero.x - 84, hero.y + 46, 46, 28, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  for (let i = 0; i < 3; i++) {
    const travel = (time * 0.6 + i / 3) % 1
    const x = hero.x + 260 - travel * 220
    const y = hero.y - 70 + i * 62 - 12
    ctx.strokeStyle = '#1b120c'
    ctx.lineWidth = 3.5
    strokeArrow(ctx, x, y)
    ctx.strokeStyle = '#ffd9a0'
    ctx.lineWidth = 1.5
    strokeArrow(ctx, x, y)
  }
}

function strokeArrow(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.beginPath()
  ctx.moveTo(x + 18, y)
  ctx.lineTo(x, y)
  ctx.moveTo(x + 6, y - 4)
  ctx.lineTo(x, y)
  ctx.lineTo(x + 6, y + 4)
  ctx.stroke()
}

function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string) {
  ctx.font = '600 10px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.lineWidth = 3
  ctx.strokeStyle = 'rgba(8, 14, 20, 0.85)'
  ctx.strokeText(text, x, y)
  ctx.fillStyle = color
  ctx.fillText(text, x, y)
}

export function paint(ctx: CanvasRenderingContext2D, images: Images, scene: Scene, camera: Camera) {
  const { hero, foes, time } = scene
  const scale = ctx.canvas.width / camera.w
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  ctx.setTransform(scale, 0, 0, scale, -camera.x * scale, -camera.y * scale)
  ctx.imageSmoothingQuality = 'high'
  drawGround(ctx, images, scene.stage, time, scene.lean)
  drawCreatures(ctx, images, time, foes, hero, at => behindHero(at, hero))
  const { motion, step } = scene.pose
  if (motion === 'dash' && step !== null && scene.travel !== null) drawTrail(ctx, images, scene.pose, hero, scene.travel)
  const tip = drawHero(ctx, images, scene.pose, hero)
  drawCreatures(ctx, images, time, foes, hero, at => !behindHero(at, hero))
  drawBeats(ctx, images['pilot/casts.png'], scene.spell, beats(scene.spell, tip, scene.locked, scene.since))
  if (scene.threats) drawThreats(ctx, hero, time)
  if (!scene.labels) return
  label(ctx, 'Trương Cổ', hero.x, hero.y - 44, '#fff3d6')
  const boss = foes[bossIndex(foes.length)]
  if (boss) label(ctx, 'Trại Chủ Hắc Lâm', boss.x, boss.y - 70, '#ffb08a')
  label(ctx, SPELL_NAMES[scene.spell], camera.x + camera.w / 2, camera.y + 18, '#ffdc82')
}

export function drawTrail(
  ctx: CanvasRenderingContext2D,
  images: Images,
  pose: Pose,
  hero: Point,
  travel: Dir,
) {
  const angle = angleOf(travel)
  for (const [back, alpha] of [
    [34, 0.18],
    [17, 0.34],
  ] as const) {
    ctx.globalAlpha = alpha
    drawHero(ctx, images, pose, {
      x: hero.x - Math.cos(angle) * back,
      y: hero.y - Math.sin(angle) * back,
    })
  }
  ctx.globalAlpha = 1
}

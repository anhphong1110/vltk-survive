import type { Scene } from 'phaser'
import { frameKey, MOTION_FRAMES, type Figure, type FrameKey, type Look } from './types'

export const BAKE_SCALE = 3
const PADDING = 2
const COLUMNS = Math.max(...Object.values(MOTION_FRAMES))

export function figureFrames({ motions, facings }: Figure): FrameKey[] {
  return motions.flatMap((motion) =>
    facings.flatMap((facing) => Array.from({ length: MOTION_FRAMES[motion] }, (_, index) => frameKey(motion, facing, index))),
  )
}

export function bakeFigure(scene: Scene, key: string, figure: Figure, look: Look): void {
  const signature = `${look.accent}/${look.tier}`
  if (scene.textures.exists(key)) {
    if ((scene.textures.get(key).customData as { look?: string }).look === signature) return
    scene.textures.remove(key)
  }
  const width = figure.width * BAKE_SCALE
  const height = figure.height * BAKE_SCALE
  const cell = { w: width + PADDING * 2, h: height + PADDING * 2 }
  const frames = figureFrames(figure)
  const texture = scene.textures.createCanvas(key, cell.w * COLUMNS, cell.h * Math.ceil(frames.length / COLUMNS))!
  const { context } = texture
  frames.forEach((frame, index) => {
    const x = (index % COLUMNS) * cell.w + PADDING
    const y = Math.floor(index / COLUMNS) * cell.h + PADDING
    context.save()
    context.translate(x, y)
    context.beginPath()
    context.rect(0, 0, width, height)
    context.clip()
    context.scale(BAKE_SCALE, BAKE_SCALE)
    figure.paint(context, frame, look)
    context.restore()
    texture.add(frame, 0, x, y, width, height)
  })
  texture.customData = { look: signature }
  texture.refresh()
}

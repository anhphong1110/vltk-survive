import type { Scene } from 'phaser'
import { frameKey, framesOf, MOTION_FRAMES, type Figure, type FrameKey, type Look } from './types'

export const BAKE_SCALE = 3
const PADDING = 2
const COLUMNS = Math.max(...Object.values(MOTION_FRAMES))

export function figureFrames(figure: Figure): FrameKey[] {
  return figure.motions.flatMap((motion) =>
    figure.facings.flatMap((facing) => Array.from({ length: framesOf(figure, motion) }, (_, index) => frameKey(motion, facing, index))),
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
  const columns = Math.min(COLUMNS, frames.length)
  const texture = scene.textures.createCanvas(key, cell.w * columns, cell.h * Math.ceil(frames.length / columns))!
  const { context } = texture
  frames.forEach((frame, index) => {
    const x = (index % columns) * cell.w + PADDING
    const y = Math.floor(index / columns) * cell.h + PADDING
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

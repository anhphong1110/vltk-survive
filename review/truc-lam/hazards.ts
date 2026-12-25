import type { Point } from '../../src/sim/arena'
import { LINE_WIDTH } from '../../src/sim/telegraphs'

export interface Warning {
  shape: 'circle' | 'line'
  at: Point
  size: number
  angle: number
  progress: number
}

export interface Shot {
  at: Point
  angle: number
  style: 'arrow' | 'needle'
}

const EDGE = '#ff5a3c'
const FILL = 'rgba(255, 90, 60, 0.2)'

function outline(ctx: CanvasRenderingContext2D, { shape, size }: Warning, scale: number) {
  ctx.beginPath()
  if (shape === 'circle') ctx.arc(0, 0, size * scale, 0, Math.PI * 2)
  else ctx.rect(0, -LINE_WIDTH / 2, size * scale, LINE_WIDTH)
}

export function drawWarnings(ctx: CanvasRenderingContext2D, warnings: readonly Warning[]) {
  for (const warning of warnings) {
    ctx.save()
    ctx.translate(warning.at.x, warning.at.y)
    ctx.rotate(warning.angle)
    ctx.fillStyle = FILL
    outline(ctx, warning, warning.progress)
    ctx.fill()
    ctx.strokeStyle = EDGE
    ctx.lineWidth = 2
    outline(ctx, warning, 1)
    ctx.stroke()
    ctx.restore()
  }
}

export function drawShots(ctx: CanvasRenderingContext2D, shots: readonly Shot[]) {
  for (const { at, angle, style } of shots) {
    const [length, color] = style === 'arrow' ? [18, '#ffd9b0'] : [10, '#ff8a9a']
    ctx.save()
    ctx.translate(at.x, at.y)
    ctx.rotate(angle)
    ctx.strokeStyle = '#2a0d0a'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(-length / 2, 0)
    ctx.lineTo(length / 2, 0)
    ctx.stroke()
    ctx.strokeStyle = color
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(length / 2 + 4, 0)
    ctx.lineTo(length / 2 - 2, -3.5)
    ctx.lineTo(length / 2 - 2, 3.5)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }
}

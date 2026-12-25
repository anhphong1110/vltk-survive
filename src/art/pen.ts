export type Pen = Pick<
  CanvasRenderingContext2D,
  | 'save'
  | 'restore'
  | 'translate'
  | 'scale'
  | 'rotate'
  | 'beginPath'
  | 'closePath'
  | 'moveTo'
  | 'lineTo'
  | 'quadraticCurveTo'
  | 'ellipse'
  | 'fill'
  | 'stroke'
  | 'createLinearGradient'
  | 'createRadialGradient'
  | 'fillStyle'
  | 'strokeStyle'
  | 'lineWidth'
  | 'lineCap'
  | 'lineJoin'
  | 'globalAlpha'
>

export interface Ink {
  fill?: string | CanvasGradient
  line?: string | null
  width?: number
}

export const OUTLINE = '#1a0f12'
const OUTLINE_WIDTH = 1.6

export function trace(pen: Pen, path: string): void {
  pen.beginPath()
  for (const [, command, rest] of path.matchAll(/([MLQZ])([^MLQZ]*)/g)) {
    const values = rest.match(/-?\d*\.?\d+/g)?.map(Number) ?? []
    if (command === 'M') pen.moveTo(values[0], values[1])
    else if (command === 'L') pen.lineTo(values[0], values[1])
    else if (command === 'Q') pen.quadraticCurveTo(values[0], values[1], values[2], values[3])
    else pen.closePath()
  }
}

export function ink(pen: Pen, { fill, line = OUTLINE, width = OUTLINE_WIDTH }: Ink): void {
  if (fill !== undefined) {
    pen.fillStyle = fill
    pen.fill()
  }
  if (line === null) return
  pen.strokeStyle = line
  pen.lineWidth = width
  pen.lineCap = 'round'
  pen.lineJoin = 'round'
  pen.stroke()
}

export function shape(pen: Pen, path: string, style: Ink): void {
  trace(pen, path)
  ink(pen, style)
}

export function stroke(pen: Pen, path: string, color: string, width: number): void {
  shape(pen, path, { line: color, width })
}

export function oval(pen: Pen, x: number, y: number, rx: number, ry: number, style: Ink, start = 0, end = Math.PI * 2): void {
  pen.beginPath()
  pen.ellipse(x, y, rx, ry, 0, start, end)
  ink(pen, style)
}

export function circle(pen: Pen, x: number, y: number, radius: number, style: Ink): void {
  oval(pen, x, y, radius, radius, style)
}

export function sideLight(pen: Pen, left: number, right: number, stops: readonly string[]): CanvasGradient {
  const gradient = pen.createLinearGradient(left, 0, right, 0)
  stops.forEach((color, index) => gradient.addColorStop(index / (stops.length - 1), color))
  return gradient
}

export function halo(pen: Pen, x: number, y: number, radius: number, color: string): void {
  const gradient = pen.createRadialGradient(x, y, 0, x, y, radius)
  gradient.addColorStop(0, `${color}b0`)
  gradient.addColorStop(1, `${color}00`)
  circle(pen, x, y, radius, { fill: gradient, line: null })
}

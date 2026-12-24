import type { Painter } from '../../src/view/painter'

export interface Call {
  shape: string
  y: number
  alpha: number
  originY?: number
}

export function recordPainter(draw: (painter: Painter) => void): Call[] {
  const calls: Call[] = []
  const add = (shape: string, y: number, alpha = 1, originY?: number) => calls.push({ shape, y, alpha, originY })
  draw({
    begin: () => {},
    end: () => {},
    draw: (shape, _x, y, _width, _height, _color, alpha) => add(shape, y, alpha),
    disc: (_x, y, _radius, _color, alpha) => add('disc', y, alpha),
    ring: (_x, y, _radius, _color, alpha) => add('ring', y, alpha),
    line: (from, _to, _width, _color, alpha) => add('line', from.y, alpha),
    sprite: (key, _frame, _x, y, options) => add(key, y, options?.alpha, options?.originY),
  })
  return calls
}

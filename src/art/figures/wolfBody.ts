import type { Point } from '../../sim/arena'
import { circle, oval, shape, sideLight, stroke, type Pen } from '../pen'
import { tube } from './humanoid'

export interface WolfCoat {
  fur: { base: string; dark: string; light: string }
  paw: string
  belly: string
  eye: string
  collar: string
}

const PAW_RADIUS = 1.7
const STRIDE = 3.4
const LIFT = 3

const LEGS = [
  { hipX: -8, offset: Math.PI * 0.5, far: true },
  { hipX: 6, offset: Math.PI * 1.5, far: true },
  { hipX: -11, offset: 0, far: false },
  { hipX: 3, offset: Math.PI, far: false },
]

function leg(pen: Pen, hip: Point, phase: number, color: string, paw: string): void {
  const foot = { x: hip.x + Math.cos(phase) * STRIDE, y: -PAW_RADIUS - Math.max(0, Math.sin(phase)) * LIFT }
  const knee = { x: (hip.x + foot.x) / 2 - 1.2, y: (hip.y + foot.y) / 2 }
  tube(pen, [hip, knee, foot], [2.6, 1.8, 1.4], color)
  circle(pen, foot.x, foot.y, PAW_RADIUS, { fill: paw })
}

function tail(pen: Pen, wag: number, { fur }: WolfCoat): void {
  shape(pen, `M-11,-13 Q-18,${-17 + wag} -19,${-10 + wag} Q-15,${-11 + wag} -10,-8 Z`, { fill: fur.dark })
}

function body(pen: Pen, { fur, belly }: WolfCoat): void {
  shape(pen, 'M-13,-12 Q-10,-17 -2,-15 Q6,-18 10,-14 Q12,-8 7,-6 Q-2,-8 -8,-6 Q-15,-6 -13,-12 Z', {
    fill: sideLight(pen, -13, 12, [fur.dark, fur.base, fur.light]),
  })
  shape(pen, 'M-6,-8 Q0,-10 7,-9 L6,-6.5 Q0,-8 -6,-7 Z', { fill: belly, line: null })
  stroke(pen, 'M-8,-14.5 L-6,-12 M-3,-14.5 L-1,-12', fur.dark, 1)
}

function head(pen: Pen, nod: number, { fur, belly, eye, collar }: WolfCoat): void {
  pen.save()
  pen.translate(0, nod)
  shape(pen, 'M7,-21 L8,-27 L12,-21 Z', { fill: fur.dark })
  shape(pen, 'M4,-15 Q5,-23 11,-23 Q15,-22 16,-19 L20,-17 Q21,-14 18,-13.5 L12,-12 Q8,-9 5,-9 Z', {
    fill: sideLight(pen, 4, 20, [fur.base, fur.light]),
  })
  shape(pen, 'M11,-21 L13.5,-26 L15,-20 Z', { fill: fur.dark })
  shape(pen, 'M12,-14 L19,-14 L17,-12.5 L12,-12 Z', { fill: belly, line: null })
  oval(pen, 13.6, -18.4, 1.3, 1, { fill: eye, line: null })
  circle(pen, 19.8, -15.8, 1.2, { fill: '#1a0f12', line: null })
  shape(pen, 'M4,-19 L9,-20 L13,-10 L8,-8 Z', { fill: collar })
  pen.restore()
}

export function drawWolf(pen: Pen, phase: number, coat: WolfCoat): void {
  const bob = Math.sin(phase * 2) * 0.6
  const legs = (far: boolean) => {
    for (const { hipX, offset } of LEGS.filter((one) => one.far === far)) {
      leg(pen, { x: hipX, y: -10 + bob }, phase + offset, far ? coat.fur.dark : coat.fur.base, coat.paw)
    }
  }
  legs(true)
  pen.save()
  pen.translate(0, bob)
  tail(pen, Math.sin(phase) * 2, coat)
  body(pen, coat)
  pen.restore()
  legs(false)
  head(pen, bob - Math.sin(phase) * 0.8, coat)
}

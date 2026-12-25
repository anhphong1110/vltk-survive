import { bar, CLOTH, disc, GOLD, IRON, path, polygon, ring, type Draw, type Ramp } from './marks'

const PLAIN: Ramp = ['#54464a', '#44383c', '#362c30']
const BACKING: Ramp = ['#181012', '#140d0f', '#100a0c']

const MOUSE_BODY = 'M5 9Q5 2 12 2Q19 2 19 9L19 16Q19 22 12 22Q5 22 5 16Z'

const mouse =
  (lit: 'left' | 'right'): Draw =>
  (pen) => {
    path(pen, MOUSE_BODY, PLAIN)
    path(pen, lit === 'left' ? 'M5 11L5 9Q5 2 12 2L12 11Z' : 'M19 11L19 9Q19 2 12 2L12 11Z', GOLD)
    bar(pen, 5, 11, 19, 11, 1.2, CLOTH)
    bar(pen, 12, 2, 12, 11, 1.2, CLOTH)
  }

const lock: Draw = (pen) => {
  ring(pen, 12, 9, 7, 4, IRON)
  polygon(pen, [3, 10, 21, 10, 21, 22, 3, 22], GOLD)
  disc(pen, 12, 15, 2, PLAIN)
  bar(pen, 12, 15, 12, 19, 1.8, PLAIN)
}

const roundBadge: Draw = (pen) => {
  disc(pen, 12, 12, 11.5, BACKING)
  ring(pen, 12, 12, 11.5, 10.3, IRON)
}

const squareBadge: Draw = (pen) => {
  polygon(pen, [3, 0.5, 21, 0.5, 23.5, 3, 23.5, 21, 21, 23.5, 3, 23.5, 0.5, 21, 0.5, 3], BACKING)
  polygon(pen, [3, 0.5, 21, 0.5, 23.5, 3, 23.5, 21, 21, 23.5, 3, 23.5, 0.5, 21, 0.5, 3, 3, 0.5, 3.6, 1.8, 1.8, 3.6, 1.8, 20.4, 3.6, 22.2, 20.4, 22.2, 22.2, 20.4, 22.2, 3.6, 20.4, 1.8, 3.6, 1.8, 3, 0.5], IRON)
}

export const UI_ICONS = {
  mouseLeft: mouse('left'),
  mouseRight: mouse('right'),
  lock,
  roundBadge,
  squareBadge,
} satisfies Record<string, Draw>

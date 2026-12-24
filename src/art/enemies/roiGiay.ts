import { ENEMIES } from '../../data/enemies'
import { stamp, type PixelGrid } from '../pixels'
import { enemyArt, type Motion } from './design'
import { column, line, lit, oval, stampPair, taper } from './draw'

const CX = 13

const EYE = ['kkk.', 'kEEk', 'kEek', '.kkk']

function handOf(side: number, swing: number): [number, number] {
  return [CX + (side < 0 ? -11 : 9), side * swing]
}

function paintRods(grid: PixelGrid, top: number, swing: number): void {
  for (const side of [-1, 1]) {
    const [x, raise] = handOf(side, swing)
    line(grid, x + 1, top + raise, x + 1, 29, 'b')
  }
}

function paintArms(grid: PixelGrid, top: number, swing: number): void {
  for (const side of [-1, 1]) {
    const [x, raise] = handOf(side, swing)
    line(grid, CX + (side < 0 ? -4 : 2), top + 4, x, top + raise, 'p', 3)
  }
}

function paintRobe(grid: PixelGrid, top: number, swing: number): void {
  column(grid, CX, top, taper(4, 9, 9), lit('ppqs'), swing)
  for (let x = -9; x < 9; x += 3) stamp(grid, ['ss', '.s'], CX + x + Math.round(swing / 2), top + 9)
  line(grid, CX - 4, top, CX + 3, top + 5, 'r', 2)
  column(grid, CX, top + 5, [7, 7], lit('rrx'), swing)
}

function paintHead(grid: PixelGrid, top: number, look: number): void {
  oval(grid, CX, top, 7, 6, lit('pppq'))
  column(grid, CX, top - 12, [1, 1, 2, 3, 4, 6, 8, 9], lit('rrx'))
  column(grid, CX, top - 5, [9], lit('bbn'))
  stampPair(grid, EYE, CX + look, 1, top - 3)
  stamp(grid, ['rr'], CX - 6 + look, top + 2)
  stamp(grid, ['rr'], CX + 4 + look, top + 2)
  stamp(grid, ['k..k', '.kk.'], CX - 2 + look, top + 2)
}

function paint(grid: PixelGrid, { lift, swing, look }: Motion): void {
  const head = 15 - lift
  paintRods(grid, head + 5, swing)
  stamp(grid, ['ss', 'ss', 'xx'], CX - 4 + swing, 26)
  stamp(grid, ['ss', 'ss', 'xx'], CX + 2 - swing, 26 - (lift === 2 ? 1 : 0))
  paintRobe(grid, head + 5, swing)
  paintArms(grid, head + 5, swing)
  paintHead(grid, head, look * 2)
}

export const ROI_GIAY = enemyArt({
  width: 26,
  height: 32,
  ground: 29,
  radius: ENEMIES.roiGiay.radius,
  palette: {
    p: '#f2ead8',
    q: '#cfc3a6',
    s: '#a2957a',
    r: '#e0493a',
    x: '#8e2a24',
    b: '#d9b766',
    n: '#96793c',
  },
  paint,
  shards: [
    ['.KKK.', 'KppqK', 'KpqsK', '.KKK.'],
    ['KKKK', 'KrrK', '.KxK', '..K.'],
    ['.KK.', 'KpqK', 'KprK', 'KKKK'],
    ['KKKKK', 'KbbnK', 'KKKKK'],
    ['KK..', 'KpKK', '.KqK', '..KK'],
  ],
})

import { ENEMIES } from '../../data/enemies'
import { put, stamp, type PixelGrid } from '../pixels'
import { enemyArt, type Motion } from './design'
import { column, line, lit, oval, span, stampPair, flat } from './draw'

const CX = 15

const EYE = ['kk...', 'kEkk.', 'kEEEk', 'kkEek', '.kkkk']
const MOUTH = ['kkkkkkkkkk', 'kpkkpkkpkk', 'kkkrrrrkkk', '.kkkrrkkk.', '..kpkkpk..']

function paintHook(grid: PixelGrid, top: number): void {
  stamp(grid, ['.gggg.', 'gg..gg', 'g....g', 'gg..gg', '.gggg.'], CX - 3, top - 7)
  column(grid, CX, top - 3, [5, 7, 7], lit('ggn'))
}

function paintPaper(grid: PixelGrid, top: number): void {
  oval(grid, CX, top + 9, 12, 10, lit('ppqs'))
  for (const offset of [-7, 0, 7]) {
    for (let y = 1; y < 18; y++) {
      const bulge = Math.round(offset * (0.55 + 0.45 * Math.sin((y / 18) * Math.PI)))
      put(grid, CX + bulge - (offset > 0 ? 1 : 0), top + y, 's')
    }
  }
}

function paintTassel(grid: PixelGrid, bottom: number, swing: number): void {
  column(grid, CX, bottom, [7, 5], lit('ggn'))
  span(grid, CX + swing, bottom + 2, 2, flat('g'))
  for (let strand = -3; strand < 3; strand++) {
    line(grid, CX + strand + swing, bottom + 3, CX + strand + swing * 2, bottom + 6 + (strand & 1), 'r')
  }
}

function paintWisps(grid: PixelGrid, top: number, swing: number): void {
  stamp(grid, ['.e', 'eE', 'Ee'], CX - 13 - swing, top + 1 + swing)
  stamp(grid, ['e.', 'Ee', 'eE'], CX + 11 - swing, top + 14 - swing)
}

function paint(grid: PixelGrid, { lift, swing, look }: Motion): void {
  const top = 12 - lift
  paintHook(grid, top)
  paintPaper(grid, top)
  paintTassel(grid, top + 19, swing)
  paintWisps(grid, top, swing)
  stampPair(grid, EYE, CX + look * 2, 1, top + 4)
  stamp(grid, MOUTH, CX - 5 + look * 2, top + 11)
}

export const DEN_LONG_MA = enemyArt({
  width: 30,
  height: 40,
  ground: 35,
  radius: ENEMIES.denLongMa.radius,
  palette: {
    p: '#e4f0d2',
    q: '#b5cca6',
    s: '#7f9c82',
    g: '#e0b04a',
    n: '#94702c',
    r: '#e4483c',
  },
  paint,
  shards: [
    ['.KKKK.', 'KppqsK', 'KpqqK.', '.KsK..', '..K...'],
    ['KKK..', 'KpqK.', 'KsqqK', '.KKKK'],
    ['KKKKK', 'KgggK', 'KnnK.', '.KK..'],
    ['KK.', 'KrK', 'KrK', '.KK'],
    ['.KK.', 'KqsK', 'KpqK', '.KK.'],
    ['KKKK', 'KgnK', 'KKKK'],
  ],
})

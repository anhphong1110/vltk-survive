import { ENEMIES } from '../../data/enemies'
import { stamp, type PixelGrid } from '../pixels'
import { enemyArt, type Motion } from './design'
import { column, lit, oval, stampPair, taper } from './draw'

const CX = 19

const EYE = ['ddd...', 'DkkddD', '.kEEkk', '.kEeek', '..kkk.']
const CURL = ['.hll.', 'hlmmd', 'lmDmd', '.mdd.']
const CURLS: [number, number][] = [
  [-7, -12],
  [2, -12],
  [-14, -8],
  [9, -8],
  [-16, -1],
  [11, -1],
  [-14, 6],
  [9, 6],
]

function paintMane(grid: PixelGrid, y: number): void {
  oval(grid, CX, y, 13, 11, lit('lmdD'))
  for (const [x, up] of CURLS) stamp(grid, CURL, CX + x, y + up)
}

function paintHaunches(grid: PixelGrid, swing: number): void {
  column(grid, CX, 24, taper(10, 14, 9), lit('lmdD'))
  stampPair(grid, ['..dd', '.ddd', '.dD.', 'dD..'], CX, 11, 21)
  for (const side of [-1, 1]) {
    const x = CX + side * 8
    const raise = side === swing ? 1 : 0
    column(grid, x, 31 - raise, [3, 4, 5, 5], lit('hlmd'))
    stamp(grid, ['D..D..D'], x - 3, 34 - raise)
  }
}

function paintFace(grid: PixelGrid, x: number, y: number): void {
  oval(grid, x, y + 1, 9, 9, lit('hllmd'))
  stampPair(grid, ['lm.', 'hDd', '.dd'], x, 6, y - 11)
  stampPair(grid, EYE, x, 1, y - 5)
  column(grid, x, y + 1, [3, 4, 3], lit('hhl'))
  stamp(grid, ['kkkk', '.kk.'], x - 2, y + 1)
  stamp(grid, ['kkkkkkkkkk', 'kckkkkkkck', '.kcckkcck.', '..kkkkkk..'], x - 5, y + 5)
}

function paintCollar(grid: PixelGrid, y: number): void {
  column(grid, CX, y - 1, [11], lit('k'))
  column(grid, CX, y, [10, 9], lit('rrx'))
  column(grid, CX, y + 2, [9], lit('k'))
  oval(grid, CX, y + 4, 3, 3, lit('yyg'))
  stamp(grid, ['gg'], CX - 1, y + 4)
}

function paint(grid: PixelGrid, { lift, swing, look }: Motion): void {
  const y = 19 - lift
  paintHaunches(grid, swing)
  paintMane(grid, y)
  paintFace(grid, CX + look * 2, y)
  paintCollar(grid, y + 10)
}

export const SU_TU_DA = enemyArt({
  width: 38,
  height: 38,
  ground: 35,
  radius: ENEMIES.suTuDa.radius,
  palette: {
    h: '#d3d9d2',
    l: '#aab3ad',
    m: '#86908d',
    d: '#646d6e',
    D: '#474e53',
    c: '#eee6d2',
    r: '#d94a38',
    x: '#8c2a22',
    y: '#f0cf6a',
    g: '#a8822e',
  },
  paint,
  shards: [
    ['..KKK.', '.KhllK', 'KhlmdK', 'KlmdDK', '.KKKK.'],
    ['KKKK..', 'KlmmKK', 'KmddDK', '.KKKK.'],
    ['.KKK.', 'KlDlK', 'KmDmK', '.KKK.'],
    ['KKKKK', 'KrrxK', '.KKKK'],
    ['.KK.', 'KhlK', 'KmdK', '.KK.'],
    ['KK.', 'KyK', 'KgK', '.KK'],
  ],
})

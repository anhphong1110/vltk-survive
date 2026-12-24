import { ENEMIES } from '../../data/enemies'
import { stamp, type PixelGrid } from '../pixels'
import { enemyArt, type Motion } from './design'
import { column, line, lit, oval, stampPair } from './draw'

const CX = 19
const BODY = [5, 7, 9, 10, 10, 11, 11, 11, 11, 11, 11, 12, 12, 13, 14, 15]

const EYE = ['kkk..', 'kEEkk', 'kEEEk', '.kEek', '..kk.']

function paintLoop(grid: PixelGrid, top: number): void {
  stamp(grid, ['..aaaa..', '.aa..aa.', 'aa....aa', '.bb..bb.'], CX - 4, top - 4)
}

function paintBody(grid: PixelGrid, top: number, swing: number): void {
  column(grid, CX, top, BODY, lit('habbd'), swing * 2)
  column(grid, CX - swing, top + 3, [10], lit('ddv'))
  column(grid, CX + swing, top + BODY.length, [16, 16, 15], lit('haabd'))
  for (let stud = -10; stud <= 9; stud += 5) stamp(grid, ['hh'], CX + stud + swing, top + BODY.length + 1)
}

function paintCrack(grid: PixelGrid, top: number, swing: number): void {
  const points: [number, number][] = [
    [8, 1],
    [5, 5],
    [9, 8],
    [6, 12],
    [9, 15],
    [7, 18],
  ]
  points.slice(1).forEach(([x, y], index) => {
    const [fromX, fromY] = points[index]
    line(grid, CX + fromX - 1, top + fromY, CX + x - 1, top + y, 'k', 3)
    line(grid, CX + fromX, top + fromY, CX + x, top + y, 'c')
  })
  stamp(grid, ['cc'], CX + 4 + swing, top + 9)
}

function paint(grid: PixelGrid, { lift, swing, look }: Motion): void {
  const top = 11 - lift
  paintLoop(grid, top)
  oval(grid, CX - swing * 3, top + 20, 3, 3, lit('abd'))
  paintBody(grid, top, swing)
  paintCrack(grid, top, swing)
  stampPair(grid, EYE, CX - 2 + look * 3, 1, top + 6)
  stamp(grid, ['.kkkkkk.', 'kkkkkkkk', 'kk.kk.kk'], CX - 6 + look * 3, top + 13)
}

export const CHUONG_NUT = enemyArt({
  width: 38,
  height: 38,
  ground: 35,
  radius: ENEMIES.chuongNut.radius,
  palette: {
    h: '#b9e0c4',
    a: '#7fb796',
    b: '#54886f',
    d: '#3a6253',
    v: '#294539',
    c: '#fff2b0',
  },
  paint,
  shards: [
    ['KKKK..', 'KhaaK.', '.KabbK', '..KbdK', '...KKK'],
    ['.KKKK', 'KabbK', 'KbdK.', '.KK..'],
    ['KKKKKK', 'KhaabK', 'KKKKKK'],
    ['.KK.', 'KaKK', 'KbK.', 'KKK.'],
    ['KKK.', 'KacK', 'KbcK', '.KKK'],
    ['.KK.', 'KhaK', 'KabK', '.KK.'],
  ],
})

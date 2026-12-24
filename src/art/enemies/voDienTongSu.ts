import { BOSS_STATS } from '../../data/bosses'
import { put, stamp, type PixelGrid } from '../pixels'
import { enemyArt, type Motion } from './design'
import { column, line, lit, oval, span, stampPair, taper, flat } from './draw'

const CX = 46

const CROWN = [
  '...........yy...........',
  '...........gg...........',
  '..y.......ygnn.......y..',
  '..g....y..ygnn..y....g..',
  '..gg...g..ygnn..g...gg..',
  '..ygg..gg.ygnn.gg..ggn..',
  '...ygg.ygggggggg..ggn...',
  '....yggggggggggggggn....',
  '.....nnnnnnnnnnnnnn.....',
]
const PAULDRON = [
  'y.................',
  'gy................',
  'ggy...............',
  'nggyy.............',
  '.ngggyyy..........',
  '.nggggggyyyy......',
  '..nggggggggggyyy..',
  '..nngggggggggggggy',
  '...nnnggggggggggnn',
  '......nnnnnnnnnnn.',
]

function paintHalo(grid: PixelGrid, y: number, swing: number): void {
  for (let step = 0; step < 180; step++) {
    const angle = (step / 180) * Math.PI * 2
    for (const radius of [22, 23]) put(grid, Math.round(CX - 0.5 + Math.cos(angle) * radius), Math.round(y + Math.sin(angle) * radius), 'g')
  }
  for (let blade = 0; blade < 7; blade++) {
    const angle = Math.PI + (blade / 6) * Math.PI + swing * 0.05
    line(
      grid,
      Math.round(CX - 1 + Math.cos(angle) * 23),
      Math.round(y + Math.sin(angle) * 23),
      Math.round(CX - 1 + Math.cos(angle) * 28),
      Math.round(y + Math.sin(angle) * 28),
      'y',
      2,
    )
  }
}

function paintSleeves(grid: PixelGrid, top: number, swing: number): void {
  for (const side of [-1, 1]) {
    const drift = side * swing
    column(grid, CX + side * 28, top + 40, [...taper(6, 10, 24 + drift), 8, 5], lit('aabbd'), side * 8)
    column(grid, CX + side * 32, top + 61 + drift, [8, 8], lit('ygn'))
  }
}

function paintRobe(grid: PixelGrid, top: number, swing: number): void {
  const halves = [...taper(16, 26, 10), ...taper(26, 24, 12), ...taper(24, 31, 34)]
  column(grid, CX, top + 34, halves, lit('aabbdd'))
  for (let x = -30; x < 28; x += 10) {
    stamp(grid, ['dddddd', '.dddd.', '..dd..'], CX + x + swing, top + 90)
  }
  column(grid, CX, top + 85, [30, 30, 31, 31], lit('ygn'))
  column(grid, CX, top + 40, taper(9, 5, 46), lit('ccsz'))
  for (const side of [-1, 1]) line(grid, CX + side * 10 - 1, top + 40, CX + side * 7 - 1, top + 85, 'g', 2)
  column(grid, CX, top + 57, [24, 24, 24, 24, 24], lit('ygn'))
  oval(grid, CX, top + 59, 6, 6, lit('yygn'))
  oval(grid, CX, top + 59, 3, 3, flat('z'))
}

function paintMask(grid: PixelGrid, x: number, y: number, swing: number): void {
  oval(grid, x, y, 13, 17, lit('ygn'))
  oval(grid, x, y, 11, 15, lit('MMNN'))
  const reach = 10 + Math.abs(swing)
  for (let row = -reach; row < reach; row++) span(grid, x, y + 1 + row, 1, flat('e'))
  const glow = [1, 2, 3, 4, 4, 3, 2, 1]
  glow.forEach((half, row) => span(grid, x, y - 3 + row, half, flat('e')))
  glow.slice(1, -1).forEach((half, row) => span(grid, x, y - 2 + row, half - 1, flat('E')))
  span(grid, x, y, 4, flat('E'))
}

function paint(grid: PixelGrid, { lift, swing, look }: Motion): void {
  const top = 7 - lift
  const headY = top + 24
  paintHalo(grid, headY, swing)
  paintSleeves(grid, top, swing)
  paintRobe(grid, top, swing)
  stampPair(grid, PAULDRON, CX, 13, top + 30)
  column(grid, CX, top + 38, [11, 10, 8, 6], lit('ygn'))
  paintMask(grid, CX + look * 3, headY, swing)
  stamp(grid, CROWN, CX - 12 + look * 2, top + 1)
  for (const side of [-1, 1]) stamp(grid, ['gg', 'zz', 'zz', 'zz', 'gg', 'yy'], CX + side * 17 - 1 + swing, top + 23)
}

export const VO_DIEN_TONG_SU = enemyArt({
  width: 92,
  height: 106,
  ground: 101,
  radius: BOSS_STATS.voDienTongSu.radius,
  palette: {
    a: '#8c80b4',
    b: '#665a90',
    d: '#46396a',
    c: '#ece6f4',
    s: '#b9b0d0',
    z: '#7a2438',
    y: '#ffeaa0',
    g: '#dfae46',
    n: '#94702e',
    M: '#2c2338',
    N: '#1d1628',
  },
  paint,
  shards: [
    ['...KKKKK..', '..KgMMMMK.', '.KgMMMMNNK', 'KgMMMNNNK.', 'KnMMNNNK..', '.KKKKKK...'],
    ['KKKKKKK..', 'KaabbbddK', '.KabbddK.', '.KbbddK..', '..KKKK...'],
    ['KKKKKKKKKK', 'KyygggggnK', '.KgnnnnnK.', '..KKKKKK..'],
    ['KK.....', 'KyKK...', 'KggyKK.', '.KnggyK', '..KKKKK'],
    ['.KKKK.', 'KccssK', 'KcsssK', 'KssssK', '.KKKK.'],
    ['KKK.....', 'KyyKKK..', '.KKggyK.', '...KKggK', '.....KKK'],
  ],
})

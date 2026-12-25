import { BOSS_STATS } from '../../data/bosses'
import { mirrored, stamp, type PixelGrid } from '../pixels'
import { enemyArt, type Motion } from './design'
import { column, line, lit, oval, span, stampPair, flat, taper } from './draw'

const CX = 40

const EYE = [
  'kkk......',
  'kEEkkk...',
  'kEEEEEkk.',
  '.kEEEEEEk',
  '.kEEeeEEk',
  '..keeeek.',
  '...kkkk..',
]
const THIRD_EYE = ['..kkkk..', '.keEEek.', 'kEEeeEEk', '.keEEek.', '..kkkk..']
const HANDLE = ['..hhhhh', '.haa...', 'haa....', 'ha.....', 'ha.....', 'haa....', '.abb...', '..bbbbb']
const FLAG = ['ppppppppp', 'pqqqqqqqp', 'pqpppppqp', 'pqpqqqpqp', 'pqpppppqp', 'pqqqqqqqp', 'ppppppppp', 'pp.ppp.pp', 'p...p...p']
const TALISMAN = ['gggggg', 'pppppp', 'ppqqpp', 'pqqqqp', 'ppqqpp', 'qqqqqq', 'ppqqpp', 'pqppqp', 'ppqqpp', 'pppppp', 'pp..pp']

function paintFlags(grid: PixelGrid, top: number, swing: number): void {
  for (const side of [-1, 1]) {
    line(grid, CX + side * 16, top + 40, CX + side * 29, top + 2, 'w', 2)
    const flag = side < 0 ? FLAG : mirrored(FLAG)
    stamp(grid, flag, CX + side * 28 - (side < 0 ? 7 : 1) + swing, top + 3)
  }
}

function paintBelly(grid: PixelGrid, top: number): void {
  const halves = [...taper(15, 27, 12), ...taper(27, 28, 12), ...taper(28, 17, 14)]
  column(grid, CX, top + 26, halves, lit('hhaabbdd'))
  column(grid, CX, top + 53, [25, 24, 23, 22], lit('gGn'))
  for (let x = -20; x < 20; x += 6) stamp(grid, ['.nn.', 'n..n', '.nn.'], CX + x, top + 53)
  stamp(grid, ['hhh', 'hh.', 'h..', 'h..'], CX - 23, top + 33)
}

function paintNeck(grid: PixelGrid, top: number): void {
  column(grid, CX, top + 18, [21, 21, 19], lit('haabd'))
  column(grid, CX, top + 21, [15, 15, 15, 16, 16], lit('abbd'))
  column(grid, CX, top + 25, [19, 20], lit('gGn'))
}

function paintLid(grid: PixelGrid, top: number, lift: number, swing: number): void {
  const x = CX + swing
  for (let up = 0; up < lift * 2; up++) span(grid, CX, top + 17 - up, 12 - up, flat('e'))
  const y = top + 10 - lift * 2
  column(grid, x, y, [12, 15, 18, 19], lit('haabd'))
  column(grid, x, y + 4, [21, 21], lit('gGn'))
  column(grid, x, y - 4, [7, 9, 11, 12], lit('abbd'))
  column(grid, x, y - 6, [9, 9], lit('gGn'))
  oval(grid, x, y - 9, 4, 3, lit('yGn'))
  stamp(grid, ['yy', 'gg'], x - 1, y - 13)
}

function paintMaw(grid: PixelGrid, x: number, y: number): void {
  column(grid, x, y, [15, 16, 16, 15, 13, 10, 6], flat('k'))
  for (let tooth = -13; tooth < 12; tooth += 5) stamp(grid, ['ccc', '.c.'], x + tooth, y)
  for (const tooth of [-9, -1, 7]) stamp(grid, ['.c.', 'ccc'], x + tooth, y + 4)
  column(grid, x, y + 4, [4, 4], lit('rrx'))
}

function paint(grid: PixelGrid, { lift, swing, look }: Motion): void {
  const top = 12 - lift
  const x = CX + look * 5
  paintFlags(grid, top, swing)
  for (const [foot, raise] of [[-18, swing > 0 ? 2 : 0], [0, 0], [18, swing < 0 ? 2 : 0]]) {
    column(grid, CX + foot, 73 - raise, [5, 6, 6, 4], lit('bddv'))
  }
  stampPair(grid, HANDLE, CX, 26, top + 28)
  paintBelly(grid, top)
  paintNeck(grid, top)
  paintLid(grid, top, lift, swing)
  stamp(grid, THIRD_EYE, x - 4, top + 21)
  stampPair(grid, EYE, x, 3, top + 30)
  paintMaw(grid, x, top + 42)
  for (const side of [-1, 1]) stamp(grid, TALISMAN, CX + side * 20 - 3 + side * Math.abs(swing), top + 44)
}

export const TRAI_CHU = enemyArt({
  width: 80,
  height: 80,
  ground: 76,
  radius: BOSS_STATS.traiChu.radius,
  palette: {
    h: '#d79a78',
    a: '#b0705a',
    b: '#8a4c48',
    d: '#663238',
    v: '#46222c',
    g: '#f2c65a',
    G: '#c8943a',
    n: '#85602a',
    y: '#fff0a8',
    w: '#c9a46a',
    p: '#f4e6b0',
    q: '#c4321f',
    c: '#f2ead2',
    r: '#e2503e',
    x: '#90282a',
  },
  paint,
  shards: [
    ['...KKKKK..', '..KhhaaaK.', '.KhaaabbbK', 'KhaabbbdK.', 'KaabbddK..', '.KKKKKK...'],
    ['KKKKKKK...', 'KabbbbdKK.', '.KbbbdddvK', '..KbddvK..', '...KKKK...'],
    ['KKKKKKKKKK', 'KggGGGGnnK', 'KGnnGGnnGK', '.KKKKKKKK.'],
    ['.KKKK.', 'KaaaaK', 'KaKKbK', 'KbK.KK', '.K....'],
    ['KKKKKKK', 'KpqqqpK', 'KpqpqpK', 'KpqqqpK', 'KKKKKKK'],
    ['..KK..', '.KyGK.', 'KhaabK', 'KabbdK', 'KKKKKK'],
  ],
})

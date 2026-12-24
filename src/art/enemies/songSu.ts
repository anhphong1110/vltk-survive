import { BOSS_STATS } from '../../data/bosses'
import { stamp, type PixelGrid } from '../pixels'
import { enemyArt, type Motion } from './design'
import { column, line, lit, oval, stampPair, taper } from './draw'

const CX = 36

const EYE = ['ggg.....', 'gkkkgg..', '.kEEkkkg', '.kEEEEEk', '.kEEeeEk', '..keeek.', '...kkk..']
const SPIKES: [number, number][] = [
  [-10, -22],
  [10, -22],
  [-20, -15],
  [20, -15],
  [-27, -3],
  [27, -3],
  [-24, 10],
  [24, 10],
]

function paintTail(grid: PixelGrid, top: number, swing: number): void {
  line(grid, CX + 17, top + 44, CX + 28, top + 30, 'd', 4)
  line(grid, CX + 28, top + 30, CX + 28, top + 12, 'd', 4)
  stamp(
    grid,
    ['.....y..', '....yy..', '..y.yf..', '..yyff..', '.yfffy..', '.yffffy.', 'yfffffy.', 'yffxxffy', '.fxxxxf.', '..xxxx..'],
    CX + 25 + swing,
    top + 3,
  )
}

function paintMane(grid: PixelGrid, x: number, y: number, swing: number): void {
  SPIKES.forEach(([dx, dy], index) => {
    const flicker = index % 2 ? swing : -swing
    for (let step = 0; step < 10; step++) {
      const at = step / 10
      const half = Math.max(1, Math.round(5 * (1 - at)))
      const tone = step > 6 ? 'y' : step > 3 ? 'f' : 'x'
      column(
        grid,
        Math.round(x + dx * (0.45 + 0.6 * at)) + (step > 6 ? flicker : 0),
        Math.round(y + dy * (0.45 + 0.6 * at)) - half,
        Array<number>(half * 2).fill(half),
        () => tone,
      )
    }
  })
  oval(grid, x, y, 19, 17, lit('ffxx'))
}

function paintBody(grid: PixelGrid, top: number, swing: number): void {
  oval(grid, CX, top + 43, 22, 13, lit('lmdD'))
  stampPair(grid, ['...ll', '..lmm', '.lmmd', 'lmmdd', 'mmdd.'], CX, 19, top + 36)
  for (const side of [-1, 1]) {
    const x = CX + side * 15
    const raise = side === swing ? 3 : 0
    column(grid, x, top + 40 - raise, taper(5, 7, 14), lit('hlmdD'))
    column(grid, x, top + 49 - raise, [7, 7], lit('ygn'))
    column(grid, x, top + 54 - raise, [8, 9, 9], lit('hlmd'))
    stamp(grid, ['c.c..c.c'], x - 4, top + 56 - raise)
  }
}

function paintHead(grid: PixelGrid, x: number, y: number): void {
  oval(grid, x, y + 1, 14, 13, lit('hllmd'))
  stamp(grid, ['..y..', '..y..', '.yg..', '.ygg.', '.ygg.', 'yggnn'], x - 2, y - 19)
  stampPair(grid, ['y....', 'gy...', 'gg...', '.ggg.', '..gnn'], x, 7, y - 15)
  stampPair(grid, EYE, x, 1, y - 8)
  column(grid, x, y + 1, [3, 4, 5, 5], lit('hlm'))
  stamp(grid, ['kkkkkk', '.kkkk.'], x - 3, y + 1)
  column(grid, x, y + 6, [10, 10, 9, 8, 6], () => 'k')
  stamp(grid, ['cc....cc....cc....', '.c....c......c..'], x - 9, y + 6)
  stamp(grid, ['.c........c.', 'cc........cc'], x - 6, y + 9)
  column(grid, x, y + 9, [3, 3], lit('ffx'))
}

function paintCollar(grid: PixelGrid, x: number, y: number, swing: number): void {
  column(grid, x, y, [15, 17, 15], lit('ygn'))
  oval(grid, x + swing, y + 7, 6, 5, lit('yygn'))
  stamp(grid, ['nnnnnn', '..nn..', '..nn..'], x - 3 + swing, y + 8)
}

function paint(grid: PixelGrid, { lift, swing, look }: Motion): void {
  const top = 9 - lift
  const x = CX + look * 4
  const y = top + 22
  paintTail(grid, top, swing)
  paintBody(grid, top, swing)
  paintMane(grid, CX, y, swing)
  paintHead(grid, x, y)
  paintCollar(grid, x, y + 15, swing)
}

export const SONG_SU = enemyArt({
  width: 72,
  height: 70,
  ground: 64,
  radius: BOSS_STATS.songSu.radius,
  palette: {
    h: '#c4f0d4',
    l: '#86c8a8',
    m: '#569c86',
    d: '#3b7268',
    D: '#2a514f',
    y: '#ffe48a',
    g: '#e6b03e',
    n: '#9a6c24',
    f: '#f07a3a',
    x: '#b83a2a',
    c: '#f4f0dc',
  },
  paint,
  shards: [
    ['...KKKK..', '..KhhllK.', '.KhllmmdK', 'KhlmmddK.', 'KlmddDK..', '.KKKKK...'],
    ['KKKKKK..', 'KlmmmdKK', '.KmddDDK', '..KKKKK.'],
    ['.K......', 'KyK.....', 'KfyKK...', '.KxffyK.', '..KxxffK', '...KKKK.'],
    ['KKKKKKK', 'KyggggK', '.KgnnK.', '..KKK..'],
    ['.KKKK.', 'KlDDlK', 'KmDDmK', 'KmmmdK', '.KKKK.'],
    ['KK...', 'KyK..', 'KgyK.', '.KggK', '..KKK'],
  ],
})

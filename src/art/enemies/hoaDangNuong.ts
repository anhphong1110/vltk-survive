import { BOSS_STATS } from '../../data/bosses'
import { put, stamp, type PixelGrid } from '../pixels'
import { enemyArt, type Motion } from './design'
import { column, line, lit, oval, stampPair, taper } from './draw'

const CX = 40

const EYE = ['kk....', 'kkkk..', 'kEEEkk', '.kEEEk', '.keeek', '..kkk.']
const CROWN = [
  '.........gg.........',
  '........ghhg........',
  '...g....ghhg....g...',
  '..ghg..gghhgg..ghg..',
  '..ghg..ghhhhg..ghg..',
  '.gghgg.ghhhhg.gghgg.',
  'gggggggggggggggggggg',
  '.GGGGGGGGGGGGGGGGGG.',
]
const PIN = ['gh.....', 'hggg...', '...gg..', '....ggg', '.......']

const PETAL = [1, 1, 2, 3, 4, 5, 6, 6, 7, 7, 7, 6, 6, 5, 4, 3]

function paintRibbons(grid: PixelGrid, top: number, swing: number): void {
  for (const side of [-1, 1]) {
    const at = (step: number): [number, number] => {
      const along = step / 24
      const wave = Math.sin(along * Math.PI * 2.5 + swing * side) * 4 * along
      return [CX - 1 + side * Math.round(12 + 21 * Math.sin(along * Math.PI * 0.6) + wave), top + Math.round(24 + 34 * along - 14 * Math.sin(along * Math.PI))]
    }
    for (let step = 0; step < 24; step++) {
      line(grid, ...at(step), ...at(step + 1), step % 8 < 5 ? 'r' : 'x', 3)
    }
  }
}

function paintPetal(grid: PixelGrid, x: number, y: number): void {
  column(grid, x, y, PETAL, lit('vvlmd'))
  for (let row = 3; row < 14; row++) put(grid, x, y + row, row < 9 ? 'v' : 'l')
  PETAL.forEach((half, row) => {
    put(grid, x - half - 1, y + row, 'd')
    put(grid, x + half, y + row, 'd')
  })
}

function paintLotus(grid: PixelGrid, top: number, swing: number): void {
  for (const side of [-1, 1]) paintPetal(grid, CX + side * 24, top + 45 - Math.abs(swing))
  for (const side of [-1, 1]) paintPetal(grid, CX + side * 14, top + 51)
  paintPetal(grid, CX, top + 53 + Math.abs(swing))
}

function paintGown(grid: PixelGrid, top: number): void {
  oval(grid, CX, top + 40, 24, 19, lit('ppqs'))
  for (const offset of [-18, -9, 8, 17]) {
    for (let y = 3; y < 36; y++) {
      const bulge = Math.round(offset * (0.6 + 0.4 * Math.sin((y / 38) * Math.PI)))
      put(grid, CX + bulge, top + 21 + y, 's')
    }
  }
  column(grid, CX, top + 55, taper(20, 15, 5), lit('gGn'))
  column(grid, CX, top + 21, [8, 11, 14, 17], lit('gGn'))
  line(grid, CX - 11, top + 24, CX - 1, top + 33, 'r', 3)
  line(grid, CX + 9, top + 24, CX - 1, top + 33, 'r', 3)
  oval(grid, CX, top + 36, 4, 4, lit('hgG'))
  stamp(grid, ['rr', 'rr', 'rr', 'rr', 'xx', 'gg', 'rr', 'r.'], CX - 1, top + 40)
}

function paintHead(grid: PixelGrid, top: number, x: number): void {
  stampPair(grid, ['..HHH..', '.HHHHH.', 'HHIHHHH', 'HIHHHHH', '.HHHHHH', '..HHHHH'], CX, 7, top + 3)
  oval(grid, CX, top + 13, 13, 11, lit('IHHHu'))
  oval(grid, x, top + 15, 10, 9, lit('fffo'))
  column(grid, x, top + 5, [7, 9, 10], lit('HHu'))
  stamp(grid, ['H', 'H', 'H', 'H', 'H', 'H', 'H', 'H', 'H'], x - 11, top + 10)
  stamp(grid, ['H', 'H', 'H', 'H', 'H', 'H', 'H', 'H', 'H'], x + 10, top + 10)
  stampPair(grid, EYE, x, 1, top + 10)
  stamp(grid, ['rrrr', '.xx.'], x - 2, top + 19)
  stamp(grid, ['q', 'q'], x - 1, top + 8)
}

function paint(grid: PixelGrid, { lift, swing, look }: Motion): void {
  const top = 9 - lift
  paintRibbons(grid, top, swing)
  paintGown(grid, top)
  paintLotus(grid, top, swing)
  paintHead(grid, top, CX + look * 3)
  stamp(grid, CROWN, CX - 10, top - 6)
  stampPair(grid, PIN, CX, 11, top + 1)
  stampPair(grid, ['g', 'h', 'g', 'r', 'r'], CX, 16, top + 8 + Math.abs(swing))
}

export const HOA_DANG_NUONG = enemyArt({
  width: 80,
  height: 84,
  ground: 78,
  radius: BOSS_STATS.hoaDangNuong.radius,
  palette: {
    p: '#ffe9d0',
    q: '#f4b9a4',
    s: '#c77f86',
    v: '#ffd4e4',
    l: '#f58fb6',
    m: '#d65a8c',
    d: '#9a3566',
    r: '#e0443c',
    x: '#8e2634',
    g: '#f3c75c',
    G: '#c0903a',
    n: '#86602c',
    h: '#fff2b4',
    H: '#3a2c4c',
    I: '#6a5484',
    u: '#271c36',
    f: '#fbe7da',
    o: '#d9b0ae',
  },
  paint,
  shards: [
    ['....KK....', '...KvlK...', '..KvlmmK..', '.KvllmmdK.', '.KlmmmddK.', '..KKKKKK..'],
    ['KKKKKKK..', 'KppqqqsK.', '.KpqqssK.', '..KqssK..', '...KKK...'],
    ['KKKKKKKKK', 'KggGhhGgK', '.KGnnnGK.', '..KKKKK..'],
    ['KKK....', 'KrrKK..', '.KxrrKK', '..KKxxK', '....KKK'],
    ['..KKK..', '.KHIHK.', 'KHIHHHK', '.KHHuK.', '..KKK..'],
    ['.K..', 'KhK.', 'KgGK', 'KgGK', '.KK.'],
  ],
})

import { ENEMIES } from '../../data/enemies'
import { stamp, type PixelGrid } from '../pixels'
import { enemyArt, type Motion } from './design'
import { column, line, lit, oval, stampPair } from './draw'

const CX = 19

const EYE = ['.kk..', 'kEEkk', 'kEEek', '.kkkk']
const SCALE = ['d..d', '.dd.']

function paintTail(grid: PixelGrid, top: number, swing: number): void {
  stamp(grid, ['hh....hh', 'ahh..hha', '.ahhhha.', '..abba..'], CX - 4 + swing, top - 3)
}

function paintDrum(grid: PixelGrid, top: number): void {
  oval(grid, CX, top + 9, 13, 9, lit('haabd'))
  for (let x = -9; x < 8; x += 5) stamp(grid, SCALE, CX + x, top + 2)
}

function paintMouth(grid: PixelGrid, x: number, y: number, gape: number): void {
  column(grid, x, y - 1, [10], lit('hha'))
  column(grid, x, y, [11, 11], lit('k'))
  for (let row = 0; row < gape; row++) column(grid, x, y + 2 + row, [9 - row], lit('k'))
  stamp(grid, ['kk'], x - 13, y - 1)
  stamp(grid, ['kk'], x + 11, y - 1)
}

function paintMallet(grid: PixelGrid, top: number, swing: number): void {
  const headX = CX + 14 + swing
  const headY = top + 2 + Math.abs(swing) * 2 + (swing < 0 ? 4 : 0)
  line(grid, CX + 13, top + 17, headX - 1, headY, 'w', 2)
  oval(grid, headX, headY, 3, 3, lit('rrx'))
}

function paintCushion(grid: PixelGrid): void {
  column(grid, CX, 25, [11, 13, 12], lit('rrx'))
  stampPair(grid, ['w', 'w', 'w'], CX, 12, 26)
}

function paint(grid: PixelGrid, { lift, swing, look }: Motion): void {
  const top = 8 - lift
  paintCushion(grid)
  paintTail(grid, top, swing)
  paintDrum(grid, top)
  stampPair(grid, EYE, CX + look * 3, 2, top + 5)
  paintMouth(grid, CX + look, top + 11, lift)
  paintMallet(grid, top, swing)
}

export const MO_GO = enemyArt({
  width: 38,
  height: 31,
  ground: 28,
  radius: ENEMIES.moGo.radius,
  palette: {
    h: '#efb06a',
    a: '#cf8342',
    b: '#a55f30',
    d: '#7c4324',
    r: '#e8503c',
    x: '#96302a',
    w: '#f0d9a0',
  },
  paint,
  shards: [
    ['.KKKK.', 'KhhaaK', 'KaabdK', '.KKKK.'],
    ['KKKKKK', 'KaaabK', '.KbddK', '..KKK.'],
    ['.KK.', 'KhaK', 'KabK', 'KdK.', 'KK..'],
    ['KKKK', 'KrrK', 'KrxK', 'KKKK'],
    ['KK..', 'KwK.', '.KwK', '..KK'],
    ['KKKK', 'KhbK', '.KKK'],
  ],
})

import { BASE_PALETTE, ELEMENT_EYES } from '../palette'
import { animate, createGrid, outlined, put, stamp, type Action, type PixelGrid, type Side } from '../pixels'
import type { EnemyArt } from './types'

const WIDTH = 30
const HEIGHT = 32
const CENTRE = 15
const GROUND = 30

const BELLY = [5, 7, 9, 10, 11, 11, 11, 11, 10, 10, 9, 8, 7, 6]
const LOOKS: Record<Side, number> = { down: 0, up: 0, left: -3, right: 3 }

interface Pose {
  squash: number
  lift: number
  lid: number
  step: number
}

const POSES: Record<Action, Pose[]> = {
  idle: [
    { squash: 0, lift: 0, lid: 0, step: 0 },
    { squash: -1, lift: 0, lid: 1, step: 0 },
  ],
  run: [
    { squash: -2, lift: 0, lid: 0, step: 0 },
    { squash: 1, lift: 2, lid: 1, step: -1 },
    { squash: 0, lift: 4, lid: 3, step: 0 },
    { squash: 0, lift: 1, lid: 1, step: 1 },
  ],
  dash: [{ squash: 2, lift: 3, lid: 2, step: 0 }],
}

function bellyProfile(squash: number): number[] {
  const rows = [...BELLY]
  for (let extra = 0; extra < squash; extra++) rows.splice(6, 0, 11)
  for (let missing = 0; missing > squash; missing--) rows.splice(6, 1)
  return rows.map((half) => half - Math.sign(squash))
}

function clay(offset: number, depth: number): string {
  const shade = offset + Math.max(0, depth - 0.65) * 1.2
  if (shade < -0.82) return 'm'
  if (shade < -0.35) return 'l'
  if (shade < 0.4) return 'm'
  return shade < 0.78 ? 'd' : 'D'
}

function row(grid: PixelGrid, y: number, half: number, pixel: (offset: number) => string): void {
  for (let x = -half; x < half; x++) put(grid, CENTRE + x, y, pixel((x + 0.5) / half))
}

function paintBody(grid: PixelGrid, top: number, profile: number[]): void {
  profile.forEach((half, index) => {
    const depth = index / (profile.length - 1)
    row(grid, top + index, half, (offset) => clay(offset, depth))
  })
  row(grid, top + 3, profile[3], (offset) => (offset > 0.4 ? 'D' : 'd'))
  const bandY = top + profile.length - 4
  for (let line = 0; line < 2; line++) {
    row(grid, bandY + line, profile[profile.length - 4 + line], (offset) => {
      const column = Math.round(offset * 11) + 22
      return column % 4 === line * 2 ? (offset > 0.4 ? 'N' : 'n') : 'D'
    })
  }
  stamp(grid, ['hh', 'h.', 'h.'], CENTRE - profile[4] + 3, top + 2)
}

function paintNeck(grid: PixelGrid, top: number): void {
  row(grid, top - 1, 5, (offset) => (offset > 0.3 ? 'D' : 'd'))
  row(grid, top - 2, 5, (offset) => (offset > 0.3 ? 'y' : 'Y'))
  row(grid, top - 3, 7, (offset) => (offset < -0.4 ? 'h' : offset > 0.4 ? 'd' : 'l'))
  row(grid, top - 4, 7, (offset) => (offset > 0.4 ? 'D' : 'm'))
}

function paintLid(grid: PixelGrid, top: number, lift: number, tilt: number): void {
  const base = top - 5 - lift
  row(grid, base, 6, (offset) => (offset > 0.3 ? 'W' : 'o'))
  stamp(grid, ['.ooooooW.', 'OOooooWWW'], CENTRE - 5 + tilt, base - 2)
  stamp(grid, ['Oo', 'oW'], CENTRE - 1 + tilt, base - 4)
}

function paintSpirit(grid: PixelGrid, top: number, gap: number): void {
  for (let up = 0; up < gap; up++) row(grid, top - 5 - up, 4 - up, (offset) => (Math.abs(offset) < 0.5 ? 'E' : 'e'))
}

function paintFace(grid: PixelGrid, x: number, y: number): void {
  stamp(grid, ['kk...', 'kEEk.', 'kEeek', '.kkk.'], CENTRE - 7 + x, y)
  stamp(grid, ['...kk', '.kEEk', 'keeEk', '.kkk.'], CENTRE + 2 + x, y)
  stamp(grid, ['k..k..k.k', 'kckkckkck', '.kkckkck.', '....k....'], CENTRE - 4 + x, y + 5)
}

function paintSeal(grid: PixelGrid, x: number, y: number): void {
  stamp(grid, ['pppp', 'pqqp', 'pppp', 'qqqq', 'pqqp', 'p.pp'], x, y)
}

function paint(action: Action, side: Side, index: number): string[] {
  const { squash, lift, lid, step } = POSES[action][index]
  const profile = bellyProfile(squash)
  const look = LOOKS[side]
  const bottom = GROUND - 2 - lift
  const top = bottom - profile.length
  const grid = createGrid(WIDTH, HEIGHT)

  stamp(grid, ['ddDD', 'DDDD'], CENTRE - 7 + step, bottom - 1)
  stamp(grid, ['ddDD', 'DDDD'], CENTRE + 3 - step, bottom - 1)
  paintBody(grid, top, profile)
  paintNeck(grid, top)
  paintLid(grid, top, lid, lid > 1 ? Math.sign(step || 1) : 0)
  paintSpirit(grid, top, lid)
  paintSeal(grid, CENTRE + 4 - Math.round(look / 2), top - 2)
  paintFace(grid, look, top + 4)
  return outlined(grid)
}

export const CHUM_TINH: EnemyArt = {
  sprite: {
    width: WIDTH,
    height: HEIGHT,
    palette: {
      ...BASE_PALETTE,
      h: '#d9ab84',
      l: '#b98460',
      m: '#946247',
      d: '#714735',
      D: '#503126',
      n: '#d8bf8c',
      N: '#96805a',
      y: '#8a7440',
      Y: '#c6a95e',
      o: '#a5744a',
      O: '#cf9c68',
      W: '#6c472f',
      k: '#1c0f10',
      c: '#e8dcc0',
      p: '#e6d9a8',
      q: '#b02e22',
      E: ELEMENT_EYES.tho.bright,
      e: ELEMENT_EYES.tho.dim,
    },
    frames: animate(paint),
  },
  eyes: { bright: 'E', dim: 'e' },
  originY: 0.625,
  statusOffset: 14,
  shards: [
    ['..KKK.', '.KlmmK', 'KhlmdK', 'KlmdK.', '.KKK..'],
    ['KKKK.', 'KnDnK', 'KmmdK', '.KddK', '..KK.'],
    ['.KK..', 'KlmK.', 'KmmmK', '.KKKK'],
    ['KKKKKK', 'KOooWK', '.KKKK.'],
    ['.KK.', 'KdDK', 'KKK.'],
    ['KK.', 'KlK', 'KmK', '.KK'],
  ],
}

import { describe, expect, test, vi } from 'vitest'
import type { ZoneSceneId } from '../../src/art/artGroups.ts'
import type { Area } from '../../src/art/scenery/stage.ts'
import zones from '../../src/art/zones/zones.json'
import { StageCamera, type StageView } from '../../src/battle/geometry/stageCamera.ts'
import { visibleTiles, zoneProps, type PlacedProp } from '../../src/battle/geometry/zoneLayout.ts'
import { ARENA_HALF_DEPTH_SU, ARENA_HALF_WIDTH_SU } from '../../src/contracts/constants.ts'
import { DEPTH_SCALE } from '../../src/shell/groundProjection.ts'

const ZONES: readonly ZoneSceneId[] = ['trucLam', 'trucLamDem', 'coTran', 'tuyetSon', 'maDien']
const HALF_WIDTH = ARENA_HALF_WIDTH_SU
const HALF_DEPTH = ARENA_HALF_DEPTH_SU * DEPTH_SCALE
const TILE: Area = { w: 800, h: 552 }

const artOf = (zone: ZoneSceneId, { file }: PlacedProp) =>
  zones[zone].props.find((prop) => `zones/${zone}/${prop.file}` === file)!

const overlap = (from: number, to: number, half: number) => Math.max(0, Math.min(to, half) - Math.max(from, -half))

const intrusion = ({ at, width, height }: PlacedProp) =>
  Math.min(overlap(at.x - width / 2, at.x + width / 2, HALF_WIDTH), overlap(at.y - height, at.y, HALF_DEPTH))

describe.each(ZONES)('props of %s', (zone) => {
  const props = zoneProps(zone)

  test('stand with their feet at least 30 su past the edge they are named for', () => {
    for (const { at, side } of props) {
      const past = { far: -at.y - HALF_DEPTH, near: at.y - HALF_DEPTH, left: -at.x - HALF_WIDTH, right: at.x - HALF_WIDTH }
      expect(past[side], `${side} ${at.x} ${at.y}`).toBeGreaterThanOrEqual(30)
    }
  })

  test('reach no more than 40 su into the arena', () => {
    for (const prop of props) expect(intrusion(prop), `${prop.side} ${prop.file}`).toBeLessThanOrEqual(40 + 1e-9)
  })

  test('keep their approved size and shape', () => {
    for (const prop of props) {
      const { size, displayLongEdge } = artOf(zone, prop)
      expect(Math.max(prop.width, prop.height)).toBeCloseTo(displayLongEdge)
      expect(prop.width / prop.height).toBeCloseTo(size[0]! / size[1]!)
    }
  })

  test('keep the tall ones off the near edge', () => {
    for (const { side, height, file } of props) {
      if (side === 'near') expect(height, file).toBeLessThanOrEqual(320)
    }
  })

  test('put one landmark in the middle of the far edge', () => {
    const landmarks = props.filter((prop) => artOf(zone, prop).role === 'landmark')

    expect(landmarks.map(({ side, at }) => [side, at.x])).toEqual([['far', 0]])
  })

  test('stand at least half a width apart', () => {
    props.forEach((a, index) => {
      for (const b of props.slice(index + 1)) {
        expect(Math.hypot(a.at.x - b.at.x, a.at.y - b.at.y)).toBeGreaterThanOrEqual((a.width + b.width) / 4)
      }
    })
  })

  test('line every edge with both banks and set fillers behind them', () => {
    const borders = new Set(zones[zone].props.filter(({ role }) => role === 'border').map(({ file }) => file))
    for (const side of ['far', 'near', 'left', 'right'] as const) {
      const banks = props.filter((prop) => prop.side === side && artOf(zone, prop).role === 'border')
      expect(new Set(banks.map((prop) => artOf(zone, prop).file)), side).toEqual(borders)
      expect(props.some((prop) => prop.side === side && artOf(zone, prop).role === 'filler'), side).toBe(true)
    }
    const roles = props.map((prop) => artOf(zone, prop).role)
    expect(roles.lastIndexOf('filler')).toBeLessThan(roles.findIndex((role) => role !== 'filler'))
  })

  test('are placed the same way every time', async () => {
    vi.resetModules()
    const again = await import('../../src/battle/geometry/zoneLayout.ts')

    expect(again.zoneProps(zone)).toEqual(props)
  })
})

describe('visible floor tiles', () => {
  const cameraView = (heroX: number, heroZ: number) => {
    const camera = new StageCamera()
    camera.resize(1920, 1080)
    camera.follow(heroX, heroZ)
    return camera.stageView
  }
  const corners = [-1, 1].flatMap((across) => [-1, 1].map((down) => [across, down] as const))
  const views: StageView[] = corners.flatMap(([across, down]) => [
    cameraView(across * HALF_WIDTH, down * ARENA_HALF_DEPTH_SU),
    { x: across * 1320 - 960, y: down * 910 - 540, w: 1920, h: 1080 },
  ])

  test.each(views)('cover the view at $x, $y with at most 16 tiles', (view) => {
    const tiles = visibleTiles(view)

    expect(tiles.length).toBeLessThanOrEqual(16)
    for (let x = view.x; x <= view.x + view.w; x += view.w / 64) {
      for (let y = view.y; y <= view.y + view.h; y += view.h / 64) {
        const covered = tiles.some((tile) =>
          x >= tile.x && x <= tile.x + TILE.w && y >= tile.y && y <= tile.y + TILE.h)
        expect(covered, `${x} ${y}`).toBe(true)
      }
    }
    for (const tile of tiles) {
      expect(tile.x < view.x + view.w && tile.x + TILE.w > view.x).toBe(true)
      expect(tile.y < view.y + view.h && tile.y + TILE.h > view.y).toBe(true)
    }
  })

  test('start a tile at the middle of the arena', () => {
    expect(visibleTiles({ x: -10, y: -10, w: 20, h: 20 })).toContainEqual({ x: 0, y: 0 })
  })
})

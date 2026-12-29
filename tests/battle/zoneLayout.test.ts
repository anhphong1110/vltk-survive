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

const viewAt = (heroX: number, heroZ: number): StageView => {
  const camera = new StageCamera()
  camera.resize(1920, 1080)
  camera.follow(heroX, heroZ)
  return camera.stageView
}

const CORNERS = [-1, 1].flatMap((across) => [-1, 1].map((down) => [across, down] as const))

const FARTHEST_VIEWS = CORNERS.map(([across, down]) => viewAt(across * HALF_WIDTH, down * ARENA_HALF_DEPTH_SU))
const SEEN_HALF_WIDTH = Math.max(...FARTHEST_VIEWS.map(({ x, w }) => x + w))
const SEEN_HALF_DEPTH = Math.max(...FARTHEST_VIEWS.map(({ y, h }) => y + h))

const SIDES = ['far', 'near', 'left', 'right'] as const

const pastEdge = ({ side, at }: PlacedProp) =>
  ({ far: -at.y - HALF_DEPTH, near: at.y - HALF_DEPTH, left: -at.x - HALF_WIDTH, right: at.x - HALF_WIDTH })[side]

const alongEdge = ({ side, at, width, height }: PlacedProp) =>
  side === 'far' || side === 'near'
    ? { centre: at.x, extent: width, seenHalf: SEEN_HALF_WIDTH }
    : { centre: at.y - height / 2, extent: height, seenHalf: SEEN_HALF_DEPTH }

const rowsOf = (zone: ZoneSceneId, side: PlacedProp['side']) => {
  const onSide = zoneProps(zone).filter((prop) => prop.side === side)
  return {
    banks: onSide.filter((prop) => artOf(zone, prop).role !== 'filler'),
    fillers: onSide.filter((prop) => artOf(zone, prop).role === 'filler'),
  }
}

function largestGap(line: readonly PlacedProp[]) {
  const spans = line.map(alongEdge).sort((a, b) => a.centre - a.extent / 2 - (b.centre - b.extent / 2))
  const half = spans[0]!.seenHalf
  let covered = -half
  let largest = 0
  for (const { centre, extent } of spans) {
    largest = Math.max(largest, Math.min(centre - extent / 2, half) - covered)
    covered = Math.max(covered, centre + extent / 2)
  }
  return Math.max(largest, half - covered)
}

describe.each(ZONES)('props of %s', (zone) => {
  const props = zoneProps(zone)

  test('stand only where the camera can look', () => {
    const unseen = props.filter(({ at, width, height }) =>
      overlap(at.x - width / 2, at.x + width / 2, SEEN_HALF_WIDTH) === 0
      || overlap(at.y - height, at.y, SEEN_HALF_DEPTH) === 0)

    expect(unseen.map(({ side, file, at }) => `${side} ${file} ${at.x} ${at.y}`)).toEqual([])
  })

  test('include every picture of the zone', () => {
    const placed = new Set(props.map((prop) => artOf(zone, prop).file))

    expect(placed).toEqual(new Set(zones[zone].props.map(({ file }) => file)))
  })

  test('stand with their feet at least 30 su past the edge they are named for', () => {
    for (const prop of props) {
      expect(pastEdge(prop), `${prop.side} ${prop.at.x} ${prop.at.y}`).toBeGreaterThanOrEqual(30)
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

  test('line every edge with both banks and some fillers', () => {
    const borders = new Set(zones[zone].props.filter(({ role }) => role === 'border').map(({ file }) => file))
    for (const side of SIDES) {
      const { banks, fillers } = rowsOf(zone, side)
      const files = banks.map((prop) => artOf(zone, prop)).filter(({ role }) => role === 'border')
      expect(new Set(files.map(({ file }) => file)), side).toEqual(borders)
      expect(fillers.length, side).toBeGreaterThan(0)
    }
  })

  test('join the banks of every edge with no gap over what the camera sees', () => {
    const gaps = Object.fromEntries(SIDES.map((side) => [side, largestGap(rowsOf(zone, side).banks)]))

    expect(gaps).toEqual({ far: 0, near: 0, left: 0, right: 0 })
  })

  test('stand the fillers farther out than the banks', () => {
    for (const side of SIDES) {
      const { banks, fillers } = rowsOf(zone, side)
      expect(Math.min(...fillers.map(pastEdge)), side).toBeGreaterThan(Math.max(...banks.map(pastEdge)))
    }
  })

  test('keep the props of one row half their mean extent apart', () => {
    for (const side of SIDES) {
      for (const row of Object.values(rowsOf(zone, side))) {
        const spans = row.map(alongEdge)
        spans.forEach((a, index) => {
          for (const b of spans.slice(index + 1)) {
            expect(Math.abs(a.centre - b.centre), side).toBeGreaterThanOrEqual((a.extent + b.extent) / 4)
          }
        })
      }
    }
  })

  test('paint in the order their feet stand', () => {
    const feet = props.map(({ at }) => at.y)

    expect(feet).toEqual(feet.toSorted((a, b) => a - b))
  })

  test('are placed the same way every time', async () => {
    vi.resetModules()
    const again = await import('../../src/battle/geometry/zoneLayout.ts')

    expect(again.zoneProps(zone)).toEqual(props)
  })
})

describe('visible floor tiles', () => {
  const views: StageView[] = CORNERS.flatMap(([across, down]) => [
    viewAt(across * HALF_WIDTH, down * ARENA_HALF_DEPTH_SU),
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

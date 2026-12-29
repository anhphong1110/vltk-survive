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

  test('stand only as far up and down as the camera can look', () => {
    const unseen = props.filter(({ at, height }) => overlap(at.y - height, at.y, SEEN_HALF_DEPTH) === 0)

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

const SCREENS = [['a phone', 360, 800], ['1920x1080', 1920, 1080], ['an ultra-wide window', 5120, 1440]] as const

const HALF_SHARE = 0.5
const TALL_ART_SU = 320
const DEEPEST_SEEN_FOOT_SU = 52.8
const CANNOT_REACH_HALF: Readonly<Record<string, number>> = {
  'zones/coTran/market-stall.webp': 0.38,
  'zones/coTran/fruit-stall.webp': 0.38,
}

interface Box {
  left: number
  right: number
  top: number
  bottom: number
}

const boxOf = ({ at, width, height }: PlacedProp): Box =>
  ({ left: at.x - width / 2, right: at.x + width / 2, top: at.y - height, bottom: at.y })

const common = (a: Box, b: Box): Box => ({
  left: Math.max(a.left, b.left),
  right: Math.min(a.right, b.right),
  top: Math.max(a.top, b.top),
  bottom: Math.min(a.bottom, b.bottom),
})

const areaOf = ({ left, right, top, bottom }: Box) => Math.max(0, right - left) * Math.max(0, bottom - top)

const sortedEdges = (edges: number[]) => [...new Set(edges)].sort((a, b) => a - b)

function uncoveredArea(box: Box, covers: readonly Box[]): number {
  if (areaOf(box) === 0) return 0
  const hits = covers.map((cover) => common(box, cover)).filter((hit) => areaOf(hit) > 0)
  const xs = sortedEdges([box.left, box.right, ...hits.flatMap(({ left, right }) => [left, right])])
  const ys = sortedEdges([box.top, box.bottom, ...hits.flatMap(({ top, bottom }) => [top, bottom])])
  let total = 0
  for (let i = 1; i < xs.length; i++) {
    for (let j = 1; j < ys.length; j++) {
      const x = (xs[i - 1]! + xs[i]!) / 2
      const y = (ys[j - 1]! + ys[j]!) / 2
      const covered = hits.some(({ left, right, top, bottom }) => x > left && x < right && y > top && y < bottom)
      if (!covered) total += (xs[i]! - xs[i - 1]!) * (ys[j]! - ys[j - 1]!)
    }
  }
  return total
}

function bestViewOf(width: number, height: number, box: Box): Box {
  const camera = new StageCamera()
  camera.resize(width, height)
  camera.follow((box.left + box.right) / 2, (box.top + box.bottom) / 2 / DEPTH_SCALE)
  const { x, y, w, h } = camera.stageView
  return { left: x, right: x + w, top: y, bottom: y + h }
}

function bestShare(zone: ZoneSceneId, file: string, width: number, height: number): number {
  const props = zoneProps(zone)
  return Math.max(0, ...props.map((prop, order) => {
    if (prop.file !== file) return 0
    const whole = boxOf(prop)
    const tall = prop.height > TALL_ART_SU
    const measured = tall ? { ...whole, top: whole.bottom - DEEPEST_SEEN_FOOT_SU } : whole
    const onScreen = common(measured, bestViewOf(width, height, measured))
    if (tall && onScreen.bottom - onScreen.top < DEEPEST_SEEN_FOOT_SU - 1e-6) return 0
    const banksInFront = props.slice(order + 1).filter((later) => artOf(zone, later).role !== 'filler').map(boxOf)
    return uncoveredArea(onScreen, banksInFront) / areaOf(measured)
  }))
}

describe.each(ZONES)('pictures of %s', (zone) => {
  const files = zones[zone].props.filter(({ role }) => role !== 'landmark').map(({ file }) => `zones/${zone}/${file}`)

  test.each(SCREENS)('can each be seen on %s: half of it, or half the foot of tall art', (_, width, height) => {
    const hidden = files
      .map((file) => ({ file, share: bestShare(zone, file, width, height) }))
      .filter(({ file, share }) => share < (CANNOT_REACH_HALF[file] ?? HALF_SHARE))
      .map(({ file, share }) => `${file} ${Math.round(share * 100)}%`)

    expect(hidden).toEqual([])
  })

  test('leave the landmark uncovered by fillers', () => {
    const props = zoneProps(zone)
    const landmark = props.findIndex((prop) => artOf(zone, prop).role === 'landmark')
    const inFront = props.slice(landmark + 1).filter((prop) =>
      artOf(zone, prop).role === 'filler' && areaOf(common(boxOf(prop), boxOf(props[landmark]!))) > 1)

    expect(inFront.map(({ file, at }) => `${file} ${at.x} ${at.y}`)).toEqual([])
  })
})

describe('props for a window wider than 3.66:1', () => {
  test('include the ones past the reach of narrower windows', () => {
    const farthest = Math.max(...ZONES.flatMap(zoneProps).map(({ at, width }) => Math.abs(at.x) - width / 2))

    expect(farthest).toBeGreaterThanOrEqual(SEEN_HALF_WIDTH)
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

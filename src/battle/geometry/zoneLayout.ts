import type { ZoneSceneId } from '../../art/artGroups.ts'
import type { Point } from '../../art/point.ts'
import { FLOOR_TILE, PAINTED_PIXEL_SU, ZONE_SCENERY, type ZoneProp } from '../../art/scenery/zones.ts'
import { ARENA_HALF_DEPTH_SU, ARENA_HALF_WIDTH_SU } from '../../contracts/constants.ts'
import { createRng, seedRngState, type Rng } from '../../contracts/rng.ts'
import { DEPTH_SCALE } from '../../shell/groundProjection.ts'
import { ARENA_MARGIN_SU, type StageView } from './stageCamera.ts'

export type Side = 'far' | 'near' | 'left' | 'right'

export interface PlacedProp {
  file: string
  at: Point
  width: number
  height: number
  mirror: boolean
  side: Side
}

const HALF_WIDTH = ARENA_HALF_WIDTH_SU
const HALF_DEPTH = ARENA_HALF_DEPTH_SU * DEPTH_SCALE
const SEEN_HALF_WIDTH = ARENA_HALF_WIDTH_SU + ARENA_MARGIN_SU
const SEEN_HALF_DEPTH = (ARENA_HALF_DEPTH_SU + ARENA_MARGIN_SU) * DEPTH_SCALE
const CLEARANCE_SU = 30
const MOST_INTRUSION_SU = 40
const TALLEST_NEAR_SU = 320
const CORNER_OVERRUN_SU = 150
const JITTER_SU = 15
const FILLER_SETBACK_SU = 20
const LANDMARK_TUCK_SU = 40

interface Edge {
  readonly side: Side
  readonly half: number
  readonly tallest: number
  readonly extent: (art: ZoneProp) => number
  readonly clearance: (art: ZoneProp) => number
  readonly footAt: (centre: number, past: number, art: ZoneProp) => Point
}

const behind = (intrusion: number) => Math.max(CLEARANCE_SU, intrusion - MOST_INTRUSION_SU)

const sideEdge = (side: Side, outward: -1 | 1): Edge => ({
  side,
  half: HALF_DEPTH,
  tallest: Infinity,
  extent: ({ height }) => height,
  clearance: ({ width }) => behind(width / 2),
  footAt: (centre, past, { height }) => ({ x: outward * (HALF_WIDTH + past), y: centre + height / 2 }),
})

const FAR_EDGE: Edge = {
  side: 'far',
  half: HALF_WIDTH,
  tallest: Infinity,
  extent: ({ width }) => width,
  clearance: () => CLEARANCE_SU,
  footAt: (centre, past) => ({ x: centre, y: -HALF_DEPTH - past }),
}

const NEAR_EDGE: Edge = {
  side: 'near',
  half: HALF_WIDTH,
  tallest: TALLEST_NEAR_SU,
  extent: ({ width }) => width,
  clearance: ({ height }) => behind(height),
  footAt: (centre, past) => ({ x: centre, y: HALF_DEPTH + past }),
}

const EDGES: readonly Edge[] = [FAR_EDGE, sideEdge('left', -1), sideEdge('right', 1), NEAR_EDGE]

function standing(edge: Edge, centre: number, past: number, art: ZoneProp, mirror: boolean): PlacedProp {
  const { file, width, height } = art
  return { file, width, height, mirror, side: edge.side, at: edge.footAt(centre, past, art) }
}

const isWithinSight = ({ at, width, height }: PlacedProp) =>
  Math.abs(at.x) - width / 2 < SEEN_HALF_WIDTH && at.y - height < SEEN_HALF_DEPTH && at.y > -SEEN_HALF_DEPTH

function inTurn(arts: readonly ZoneProp[]): () => ZoneProp {
  let used = 0
  return () => arts[used++ % arts.length]!
}

function walk(from: number, to: number, edge: Edge, nextArt: () => ZoneProp, stride: () => number) {
  const steps: { art: ZoneProp; centre: number }[] = []
  let start = from
  let covered = from
  while (covered < to) {
    const art = nextArt()
    const extent = edge.extent(art)
    steps.push({ art, centre: start + extent / 2 })
    covered = start + extent
    start += extent * stride()
  }
  return steps
}

function lineEdge(edge: Edge, props: readonly ZoneProp[], rng: Rng, landmark?: ZoneProp): PlacedProp[] {
  const borders = props.filter(({ role }) => role === 'border')
  const fillers = props.filter(({ role, height }) => role === 'filler' && height <= edge.tallest)
  const reach = edge.half + CORNER_OVERRUN_SU
  const bankLine = Math.max(...borders.map(edge.clearance)) + JITTER_SU
  const nextBank = inTurn(borders)
  const bankRun = (from: number) => walk(from, reach, edge, nextBank, () => 0.75 + rng.nextFloat() * 0.15)
  const place = (centre: number, past: number, art: ZoneProp) =>
    standing(edge, centre, past + rng.nextFloat() * JITTER_SU, art, rng.nextFloat() < 0.5)

  const banks = landmark
    ? [-1, 1].flatMap((way) => bankRun(landmark.width / 2 - LANDMARK_TUCK_SU)
      .map(({ art, centre }) => ({ art, centre: way * centre })))
    : bankRun(-reach)
  const backRow = walk(-reach, reach, edge, inTurn(fillers), () => 1.2 + rng.nextFloat() * 0.6)

  return [
    ...banks.map(({ art, centre }) => place(centre, edge.clearance(art), art)),
    ...backRow.map(({ art, centre }) =>
      place(centre, Math.max(edge.clearance(art), bankLine) + FILLER_SETBACK_SU, art)),
  ]
}

function seedOf(name: string): number {
  return [...name].reduce((seed, letter) => (Math.imul(seed, 31) + letter.charCodeAt(0)) >>> 0, 0)
}

function layOut(zone: ZoneSceneId): readonly PlacedProp[] {
  const rng = createRng(seedRngState(seedOf(zone), 'route'))
  const { props } = ZONE_SCENERY[zone]
  const landmark = props.find(({ role }) => role === 'landmark')!
  return [
    standing(FAR_EDGE, 0, CLEARANCE_SU, landmark, false),
    ...EDGES.flatMap((edge) => lineEdge(edge, props, rng, edge === FAR_EDGE ? landmark : undefined)),
  ].filter(isWithinSight).sort((a, b) => a.at.y - b.at.y)
}

const layouts = new Map<ZoneSceneId, readonly PlacedProp[]>()

export function zoneProps(zone: ZoneSceneId): readonly PlacedProp[] {
  const layout = layouts.get(zone) ?? layOut(zone)
  layouts.set(zone, layout)
  return layout
}

export function tileStarts(from: number, to: number, tile: number): readonly number[] {
  const period = tile - PAINTED_PIXEL_SU
  const first = Math.floor((from - tile) / period) + 1
  const last = Math.ceil(to / period) - 1
  return Array.from({ length: last - first + 1 }, (_, index) => (first + index) * period)
}

export function visibleTiles(view: StageView): readonly Point[] {
  const columns = tileStarts(view.x, view.x + view.w, FLOOR_TILE.w)
  return tileStarts(view.y, view.y + view.h, FLOOR_TILE.h).flatMap((y) => columns.map((x) => ({ x, y })))
}

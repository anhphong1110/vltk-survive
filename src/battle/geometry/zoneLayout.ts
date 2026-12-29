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
const SEEN_HALF_DEPTH = (ARENA_HALF_DEPTH_SU + ARENA_MARGIN_SU) * DEPTH_SCALE
const CLEARANCE_SU = 30
const MOST_INTRUSION_SU = 40
const TALLEST_NEAR_SU = 320
const CORNER_OVERRUN_SU = 150
const JITTER_SU = 15
const NEAR_JITTER_SU = 4
const IN_FRONT_SU = 1
const LANDMARK_TUCK_SU = 40

interface Edge {
  readonly side: Side
  readonly half: number
  readonly tallest: number
  readonly fillersBesideBanks: boolean
  readonly banksInLine: boolean
  readonly extent: (art: ZoneProp) => number
  readonly clearance: (art: ZoneProp) => number
  readonly footAt: (centre: number, past: number, art: ZoneProp) => Point
}

interface Step {
  readonly art: ZoneProp
  readonly centre: number
}

const behind = (intrusion: number) => Math.max(CLEARANCE_SU, intrusion - MOST_INTRUSION_SU)

const sideEdge = (side: Side, outward: -1 | 1): Edge => ({
  side,
  half: HALF_DEPTH,
  tallest: Infinity,
  fillersBesideBanks: true,
  banksInLine: false,
  extent: ({ height }) => height,
  clearance: ({ width }) => behind(width / 2),
  footAt: (centre, past, { height }) => ({ x: outward * (HALF_WIDTH + past), y: centre + height / 2 }),
})

const FAR_EDGE: Edge = {
  side: 'far',
  half: HALF_WIDTH,
  tallest: Infinity,
  fillersBesideBanks: false,
  banksInLine: false,
  extent: ({ width }) => width,
  clearance: () => CLEARANCE_SU,
  footAt: (centre, past) => ({ x: centre, y: -HALF_DEPTH - past }),
}

const NEAR_EDGE: Edge = {
  side: 'near',
  half: HALF_WIDTH,
  tallest: TALLEST_NEAR_SU,
  fillersBesideBanks: false,
  banksInLine: true,
  extent: ({ width }) => width,
  clearance: ({ height }) => behind(height),
  footAt: (centre, past) => ({ x: centre, y: HALF_DEPTH + past }),
}

const EDGES: readonly Edge[] = [FAR_EDGE, sideEdge('left', -1), sideEdge('right', 1), NEAR_EDGE]

function standing(edge: Edge, centre: number, past: number, art: ZoneProp, mirror: boolean): PlacedProp {
  const { file, width, height } = art
  return { file, width, height, mirror, side: edge.side, at: edge.footAt(centre, past, art) }
}

const isWithinSight = ({ at, height }: PlacedProp) => at.y - height < SEEN_HALF_DEPTH && at.y > -SEEN_HALF_DEPTH

function inTurn(arts: readonly ZoneProp[]): () => ZoneProp {
  let used = 0
  return () => arts[used++ % arts.length]!
}

function walk(from: number, to: number, edge: Edge, nextArt: () => ZoneProp, stride: () => number) {
  const steps: Step[] = []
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

function levelWithBanks(banks: readonly PlacedProp[], nextArt: () => ZoneProp): Step[] {
  const steps: Step[] = []
  let art = nextArt()
  for (const { at } of banks) {
    const centre = at.y + IN_FRONT_SU - art.height / 2
    const last = steps.at(-1)
    if (last && centre - last.centre < (last.art.height + art.height) / 2) continue
    steps.push({ art, centre })
    art = nextArt()
  }
  return steps
}

function lineEdge(edge: Edge, props: readonly ZoneProp[], rng: Rng, landmark?: ZoneProp): PlacedProp[] {
  const borders = props.filter(({ role }) => role === 'border')
  const fillers = props.filter(({ role, height }) => role === 'filler' && height <= edge.tallest)
  const reach = edge.half + CORNER_OVERRUN_SU
  const row = (arts: readonly ZoneProp[], landmarkTuck: number, stride: () => number) => {
    const nextArt = inTurn(arts)
    if (!landmark) return walk(-reach, reach, edge, nextArt, stride)
    return [-1, 1].flatMap((way) => walk(landmark.width / 2 - landmarkTuck, reach, edge, nextArt, stride)
      .map(({ art, centre }) => ({ art, centre: way * centre })))
  }
  const place = ({ art, centre }: Step, past: number) =>
    standing(edge, centre, past, art, rng.nextFloat() < 0.5)
  const deepestBank = Math.max(...borders.map(edge.clearance))
  const bankPast = (art: ZoneProp) => edge.banksInLine
    ? deepestBank + rng.nextFloat() * NEAR_JITTER_SU
    : edge.clearance(art) + rng.nextFloat() * JITTER_SU

  const banks = row(borders, LANDMARK_TUCK_SU, () => 0.75 + rng.nextFloat() * 0.15)
    .map((step) => place(step, bankPast(step.art)))
  const fillerSteps = edge.fillersBesideBanks
    ? levelWithBanks(banks, inTurn(fillers))
    : row(fillers, 0, () => 1.2 + rng.nextFloat() * 0.6)

  return [...banks, ...fillerSteps.map((step) => place(step, edge.clearance(step.art)))]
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

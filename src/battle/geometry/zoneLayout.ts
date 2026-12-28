import type { ZoneSceneId } from '../../art/artGroups.ts'
import type { Point } from '../../art/point.ts'
import { FLOOR_TILE, PAINTED_PIXEL_SU, ZONE_SCENERY, type PropRole, type ZoneProp } from '../../art/scenery/zones.ts'
import { ARENA_HALF_DEPTH_SU, ARENA_HALF_WIDTH_SU } from '../../contracts/constants.ts'
import { createRng, seedRngState, type Rng } from '../../contracts/rng.ts'
import { DEPTH_SCALE } from '../../shell/groundProjection.ts'
import type { StageView } from './stageCamera.ts'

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
const CLEARANCE_SU = 30
const MOST_INTRUSION_SU = 40
const TALLEST_NEAR_SU = 320
const CORNER_OVERRUN_SU = 150
const JITTER_SU = 15
const FILLER_SETBACK_SU = 40
const NUDGE_SU = 10

interface Edge {
  readonly side: Side
  readonly reach: number
  readonly tallest: number
  readonly footAt: (along: number, prop: ZoneProp, setback: number) => Point
}

const behind = (intrusion: number) => Math.max(CLEARANCE_SU, intrusion - MOST_INTRUSION_SU)

const sideEdge = (side: Side, outward: -1 | 1): Edge => ({
  side,
  reach: HALF_DEPTH + CORNER_OVERRUN_SU,
  tallest: Infinity,
  footAt: (along, { width }, setback) => ({ x: outward * (HALF_WIDTH + behind(width / 2) + setback), y: along }),
})

const FAR_EDGE: Edge = {
  side: 'far',
  reach: HALF_WIDTH + CORNER_OVERRUN_SU,
  tallest: Infinity,
  footAt: (along, _, setback) => ({ x: along, y: -HALF_DEPTH - CLEARANCE_SU - setback }),
}

const NEAR_EDGE: Edge = {
  side: 'near',
  reach: HALF_WIDTH + CORNER_OVERRUN_SU,
  tallest: TALLEST_NEAR_SU,
  footAt: (along, { height }, setback) => ({ x: along, y: HALF_DEPTH + behind(height) + setback }),
}

const EDGES: readonly Edge[] = [FAR_EDGE, sideEdge('left', -1), sideEdge('right', 1), NEAR_EDGE]

interface Placement {
  readonly prop: PlacedProp
  readonly role: PropRole
}

const crowds = (a: PlacedProp, b: PlacedProp) =>
  Math.hypot(a.at.x - b.at.x, a.at.y - b.at.y) < (a.width + b.width) / 4

function standing(edge: Edge, along: number, art: ZoneProp, rng: Rng): PlacedProp {
  const setback = rng.nextFloat() * JITTER_SU + (art.role === 'filler' ? FILLER_SETBACK_SU : 0)
  const { file, width, height } = art
  return { file, width, height, side: edge.side, at: edge.footAt(along, art, setback), mirror: rng.nextFloat() < 0.5 }
}

function lineEdge(placed: Placement[], edge: Edge, props: readonly ZoneProp[], rng: Rng): void {
  const borders = props.filter(({ role }) => role === 'border')
  const fillers = props.filter(({ role, height }) => role === 'filler' && height <= edge.tallest)
  let bordersUsed = 0
  let fillersUsed = 0
  let along = -edge.reach
  for (let step = 0; along <= edge.reach; step++) {
    const art = step % 3 === 2 ? fillers[fillersUsed++ % fillers.length]! : borders[bordersUsed++ % borders.length]!
    let prop = standing(edge, along, art, rng)
    while (placed.some((other) => crowds(prop, other.prop)) && along <= edge.reach) {
      along += NUDGE_SU
      prop = standing(edge, along, art, rng)
    }
    if (along > edge.reach) return
    placed.push({ prop, role: art.role })
    along += art.width * (0.4 + rng.nextFloat() * 0.2)
  }
}

function seedOf(name: string): number {
  return [...name].reduce((seed, letter) => (Math.imul(seed, 31) + letter.charCodeAt(0)) >>> 0, 0)
}

function layOut(zone: ZoneSceneId): readonly PlacedProp[] {
  const rng = createRng(seedRngState(seedOf(zone), 'route'))
  const { props } = ZONE_SCENERY[zone]
  const landmark = props.find(({ role }) => role === 'landmark')!
  const middle = { ...standing(FAR_EDGE, 0, landmark, rng), mirror: false }
  const placed: Placement[] = [{ prop: middle, role: 'landmark' }]
  for (const edge of EDGES) lineEdge(placed, edge, props, rng)
  const inPaintingOrder = placed.sort((a, b) =>
    Number(a.role !== 'filler') - Number(b.role !== 'filler') || a.prop.at.y - b.prop.at.y)
  return inPaintingOrder.map(({ prop }) => prop)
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

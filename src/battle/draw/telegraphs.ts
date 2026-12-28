import { ELEMENT_COLORS } from '../../art/palette.ts'
import type { Point } from '../../art/point.ts'
import { ELEMENTS } from '../../contracts/elements.ts'
import type { TelegraphBuffer } from '../../contracts/snapshot.ts'
import { toStage, type GroundPoint } from '../../shell/groundProjection.ts'
import { boundsOf, shapeAt, shapeEdges, shapePatches, type Bounds, type GroundShape } from '../geometry/telegraphShape.ts'
import type { BattleLayers, Painter } from '../layers.ts'
import { HOSTILE_COLOR, INK } from './palette.ts'

const AREA_ALPHA = 0.14
const FILL_ALPHA = 0.34
const RIM_ALPHA = 0.95
const HARMLESS_FADE = 0.45
const INK_WIDTH_SU = 6
const RIM_WIDTH_SU = 3

interface Geometry {
  shape: GroundShape
  area: readonly Point[][]
  edges: readonly Point[][]
  bounds: Bounds
}

export function createTelegraphPainter() {
  const geometries: Geometry[] = []

  const geometryAt = (telegraphs: Readonly<TelegraphBuffer>, index: number): Geometry => {
    const shape = shapeAt(telegraphs, index)
    const known = geometries[index]
    if (known && isSameShape(known.shape, shape)) return known
    const edges = shapeEdges(shape).map(projected)
    const area = shape.kind === 'ring' ? shapePatches(shape).map(projected) : edges
    return (geometries[index] = { shape, area, edges, bounds: boundsOf(edges) })
  }

  return (layers: BattleLayers, telegraphs: Readonly<TelegraphBuffer>): readonly Bounds[] => {
    const { progress } = telegraphs
    const warnings = Array.from({ length: telegraphs.count }, (_, index) => geometryAt(telegraphs, index))
    const mostAdvancedFirst = warnings.map((_, index) => index).sort((a, b) => progress[b]! - progress[a]!)
    for (const index of mostAdvancedFirst) drawWarning(layers.telegraphs, telegraphs, index, warnings[index]!)
    return warnings.map(({ bounds }) => bounds)
  }
}

const isSameShape = (a: GroundShape, b: GroundShape) =>
  a.kind === b.kind && a.x === b.x && a.z === b.z && a.facing === b.facing && a.extentA === b.extentA && a.extentB === b.extentB

function drawWarning(painter: Painter, telegraphs: Readonly<TelegraphBuffer>, index: number, geometry: Geometry): void {
  const { shape, area, edges } = geometry
  const strength = telegraphs.strikes[index] ? 1 : HARMLESS_FADE
  const color = ELEMENT_COLORS[ELEMENTS[telegraphs.elementIndex[index]!]!]
  fill(painter, area, color, AREA_ALPHA * strength)
  const filled = shapePatches(shape, telegraphs.progress[index]!).map(projected)
  fill(painter, filled, HOSTILE_COLOR, FILL_ALPHA * strength)
  for (const points of edges) {
    painter.outline(points, INK_WIDTH_SU, INK, RIM_ALPHA * strength)
    painter.outline(points, RIM_WIDTH_SU, HOSTILE_COLOR, RIM_ALPHA * strength)
  }
}

function fill(painter: Painter, patches: readonly Point[][], color: number, alpha: number): void {
  for (const points of patches) painter.polygon(points, color, alpha)
}

const projected = (points: readonly GroundPoint[]) => points.map(({ x, z }) => toStage(x, z))

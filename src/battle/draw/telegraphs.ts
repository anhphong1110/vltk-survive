import { ELEMENT_COLORS } from '../../art/palette.ts'
import { ELEMENTS } from '../../contracts/elements.ts'
import type { TelegraphBuffer } from '../../contracts/snapshot.ts'
import { toStage, type GroundPoint } from '../../shell/groundProjection.ts'
import { edgeBounds, shapeAt, shapeEdges, shapePatches, type Bounds, type GroundShape } from '../geometry/telegraphShape.ts'
import type { BattleLayers, Painter } from '../layers.ts'
import { HOSTILE_COLOR, INK } from './palette.ts'

const AREA_ALPHA = 0.14
const FILL_ALPHA = 0.34
const RIM_ALPHA = 0.95
const HARMLESS_FADE = 0.45
const INK_WIDTH_SU = 6
const RIM_WIDTH_SU = 3

interface Warning {
  index: number
  shape: GroundShape
  edges: GroundPoint[][]
}

export function drawTelegraphs(layers: BattleLayers, telegraphs: Readonly<TelegraphBuffer>): readonly Bounds[] {
  const { progress } = telegraphs
  const warnings = Array.from({ length: telegraphs.count }, (_, index): Warning => {
    const shape = shapeAt(telegraphs, index)
    return { index, shape, edges: shapeEdges(shape) }
  })
  const mostAdvancedFirst = [...warnings].sort((a, b) => progress[b.index]! - progress[a.index]!)
  for (const warning of mostAdvancedFirst) drawWarning(layers.telegraphs, telegraphs, warning)
  return warnings.map(({ edges }) => edgeBounds(edges))
}

function drawWarning(painter: Painter, telegraphs: Readonly<TelegraphBuffer>, { index, shape, edges }: Warning): void {
  const strength = telegraphs.strikes[index] ? 1 : HARMLESS_FADE
  const color = ELEMENT_COLORS[ELEMENTS[telegraphs.elementIndex[index]!]!]
  const area = shape.kind === 'ring' ? shapePatches(shape) : edges
  fill(painter, area, color, AREA_ALPHA * strength)
  fill(painter, shapePatches(shape, telegraphs.progress[index]!), HOSTILE_COLOR, FILL_ALPHA * strength)
  for (const edge of edges) {
    const points = projected(edge)
    painter.outline(points, INK_WIDTH_SU, INK, RIM_ALPHA * strength)
    painter.outline(points, RIM_WIDTH_SU, HOSTILE_COLOR, RIM_ALPHA * strength)
  }
}

function fill(painter: Painter, patches: readonly GroundPoint[][], color: number, alpha: number): void {
  for (const patch of patches) painter.polygon(projected(patch), color, alpha)
}

const projected = (points: readonly GroundPoint[]) => points.map(({ x, z }) => toStage(x, z))

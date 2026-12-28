import { ELEMENT_COLORS } from '../../art/palette.ts'
import { ELEMENTS } from '../../contracts/elements.ts'
import type { TelegraphBuffer } from '../../contracts/snapshot.ts'
import { toStage, type GroundPoint } from '../../shell/groundProjection.ts'
import { shapeAt, shapeBounds, shapeEdges, shapePatches, type Bounds, type GroundShape } from '../geometry/telegraphShape.ts'
import type { BattleLayers, Painter } from '../layers.ts'
import { HOSTILE_COLOR, INK } from './palette.ts'

const AREA_ALPHA = 0.14
const FILL_ALPHA = 0.34
const RIM_ALPHA = 0.95
const HARMLESS_FADE = 0.45
const INK_WIDTH_SU = 6
const RIM_WIDTH_SU = 3

export function drawTelegraphs(layers: BattleLayers, telegraphs: Readonly<TelegraphBuffer>): readonly Bounds[] {
  const { progress } = telegraphs
  const order = Array.from({ length: telegraphs.count }, (_, index) => index).sort((a, b) => progress[b]! - progress[a]!)
  for (const index of order) drawWarning(layers.telegraphs, telegraphs, index)
  return Array.from({ length: telegraphs.count }, (_, index) => shapeBounds(shapeAt(telegraphs, index)))
}

function drawWarning(painter: Painter, telegraphs: Readonly<TelegraphBuffer>, index: number): void {
  const shape = shapeAt(telegraphs, index)
  const strength = telegraphs.strikes[index] ? 1 : HARMLESS_FADE
  const color = ELEMENT_COLORS[ELEMENTS[telegraphs.elementIndex[index]!]!]
  fill(painter, shape, 1, color, AREA_ALPHA * strength)
  fill(painter, shape, telegraphs.progress[index]!, HOSTILE_COLOR, FILL_ALPHA * strength)
  for (const edge of shapeEdges(shape)) {
    const points = projected(edge)
    painter.outline(points, INK_WIDTH_SU, INK, RIM_ALPHA * strength)
    painter.outline(points, RIM_WIDTH_SU, HOSTILE_COLOR, RIM_ALPHA * strength)
  }
}

function fill(painter: Painter, shape: GroundShape, progress: number, color: number, alpha: number): void {
  for (const patch of shapePatches(shape, progress)) painter.polygon(projected(patch), color, alpha)
}

const projected = (points: readonly GroundPoint[]) => points.map(({ x, z }) => toStage(x, z))

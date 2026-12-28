import { BOOKS, type Flipbook } from '../../art/effects/flipbook.ts'
import { ELEMENT_COLORS } from '../../art/palette.ts'
import { ELEMENTS } from '../../contracts/elements.ts'
import type { EffectKindId, WorldSnapshot } from '../../contracts/snapshot.ts'
import { DEPTH_SCALE, toStage } from '../../shell/groundProjection.ts'
import { shapePatches } from '../geometry/telegraphShape.ts'
import type { BattleLayers, Painter } from '../layers.ts'
import { HOSTILE_COLOR, INK } from './palette.ts'

const ARRAY_FOOTPRINT = { width: 360, height: 258 }
const ARRAY_FPS = 12
const FILL_ALPHA = 0.22
const RIM_ALPHA = 0.85
const INK_WIDTH_SU = 5
const RIM_WIDTH_SU = 2

const OWN_ARRAYS: Partial<Record<EffectKindId, Flipbook>> = { tranPhu: BOOKS.array, thienLoiVong: BOOKS.arrayJade }
const HAZARD_COLORS: Partial<Record<EffectKindId, number>> = {
  'hazard:stake': 0xb08d57,
  'hazard:fire': 0xff6a1f,
  'hazard:ice': 0x9fe4ff,
}

export function drawFields(layers: BattleLayers, world: Readonly<WorldSnapshot>, nowMs: number): void {
  const { fields } = world
  for (let slot = 0; slot < fields.count; slot++) {
    const kind = world.effectKinds[fields.kindIndex[slot]!]!
    const x = fields.x[slot]!
    const z = fields.z[slot]!
    const radius = fields.radius[slot]!
    const hostile = fields.hostile[slot] !== 0
    const painter = hostile ? layers.hostileFields : layers.playerFields
    const array = hostile ? undefined : OWN_ARRAYS[kind]
    if (array) drawArray(painter, array, x, z, radius, nowMs)
    else {
      const color = HAZARD_COLORS[kind] ?? ELEMENT_COLORS[ELEMENTS[fields.elementIndex[slot]!]!]
      drawEllipse(painter, x, z, radius, color, hostile)
    }
  }
}

function drawArray(painter: Painter, book: Flipbook, x: number, z: number, radius: number, nowMs: number): void {
  const center = toStage(x, z)
  const frame = book.first + (Math.floor((nowMs / 1000) * ARRAY_FPS) % book.frames)
  const width = (radius * 2 * book.width) / ARRAY_FOOTPRINT.width
  const height = (radius * 2 * DEPTH_SCALE * book.height) / ARRAY_FOOTPRINT.height
  painter.sprite(book.key, frame, center.x, center.y, { width, height })
}

function drawEllipse(painter: Painter, x: number, z: number, radius: number, color: number, hostile: boolean): void {
  const patches = shapePatches({ kind: 'circle', x, z, facing: 0, extentA: radius, extentB: 0 })
  for (const patch of patches) {
    const points = patch.map((point) => toStage(point.x, point.z))
    painter.polygon(points, color, FILL_ALPHA)
    if (hostile) painter.outline(points, INK_WIDTH_SU, INK, RIM_ALPHA)
    painter.outline(points, RIM_WIDTH_SU, hostile ? HOSTILE_COLOR : color, RIM_ALPHA)
  }
}

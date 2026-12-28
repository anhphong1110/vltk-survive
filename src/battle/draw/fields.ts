import { ELEMENT_COLORS } from '../../art/palette.ts'
import { ELEMENTS } from '../../contracts/elements.ts'
import type { EffectKindId, WorldSnapshot } from '../../contracts/snapshot.ts'
import { DEPTH_SCALE, toStage } from '../../shell/groundProjection.ts'
import { fieldKey } from '../effects/skillEntities.ts'
import { shapePatches, type Bounds } from '../geometry/telegraphShape.ts'
import type { BattleLayers, Painter } from '../layers.ts'
import { HOSTILE_COLOR, INK } from './palette.ts'

const FILL_ALPHA = 0.22
const RIM_ALPHA = 0.85
const INK_WIDTH_SU = 5
const RIM_WIDTH_SU = 2

const HAZARD_COLORS: Partial<Record<EffectKindId, number>> = {
  'hazard:stake': 0xb08d57,
  'hazard:fire': 0xff6a1f,
  'hazard:ice': 0x9fe4ff,
}

export function hostileFieldBounds({ fields }: Readonly<WorldSnapshot>): Bounds[] {
  return Array.from({ length: fields.count }, (_, slot) => slot)
    .filter((slot) => fields.hostile[slot] !== 0)
    .map((slot) => {
      const x = fields.x[slot]!
      const z = fields.z[slot]!
      const radius = fields.radius[slot]!
      return {
        left: x - radius,
        right: x + radius,
        top: (z - radius) * DEPTH_SCALE,
        bottom: (z + radius) * DEPTH_SCALE,
      }
    })
}

export function drawFields(layers: BattleLayers, world: Readonly<WorldSnapshot>, skip?: ReadonlySet<number>): void {
  const { fields } = world
  for (let slot = 0; slot < fields.count; slot++) {
    if (skip?.has(fieldKey(fields.uid[slot]!))) continue
    const kind = world.effectKinds[fields.kindIndex[slot]!]!
    const hostile = fields.hostile[slot] !== 0
    const painter = hostile ? layers.hostileFields : layers.playerFields
    const color = HAZARD_COLORS[kind] ?? ELEMENT_COLORS[ELEMENTS[fields.elementIndex[slot]!]!]
    drawEllipse(painter, fields.x[slot]!, fields.z[slot]!, fields.radius[slot]!, color, hostile)
  }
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

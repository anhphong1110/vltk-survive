import { ELEMENT_COLORS } from '../../art/palette.ts'
import { toStage, type GroundPoint } from '../../shell/groundProjection.ts'
import { shapePatches } from '../geometry/telegraphShape.ts'
import type { Painter } from '../layers.ts'
import type { BattleEffect, CueLook, GroundArea } from './effectTypes.ts'

type Cue = Extract<BattleEffect, { kind: 'cue' }>
type Detail = (painter: Painter, area: GroundArea, color: number, alpha: number) => void

const FILL_ALPHA = 0.16
const RIM_ALPHA = 0.9
const RIM_WIDTH_SU = 3
const GROWTH_FROM = 0.6

const still: ReadonlySet<CueLook> = new Set(['area', 'pulse', 'swap'])

function rimOf({ x, z, radius, facing = 0, halfAngle }: GroundArea) {
  const kind = halfAngle === undefined ? 'circle' : 'cone'
  const [patch = []] = shapePatches({ kind, x, z, facing, extentA: radius, extentB: halfAngle ?? 0 })
  return patch.map((point) => toStage(point.x, point.z))
}

function rays(count: number, inner: number, outer: number): Detail {
  return (painter, { x, z, radius }, color, alpha) => {
    for (let index = 0; index < count; index++) {
      const angle = ((index + 0.5) / count) * Math.PI * 2
      const at = (reach: number): GroundPoint => ({ x: x + Math.cos(angle) * reach, z: z + Math.sin(angle) * reach })
      const from = at(radius * inner)
      const to = at(radius * outer)
      painter.line(toStage(from.x, from.z), toStage(to.x, to.z), RIM_WIDTH_SU, color, alpha)
    }
  }
}

const innerRing: Detail = (painter, area, color, alpha) =>
  painter.outline(rimOf({ ...area, radius: area.radius * 0.6 }), RIM_WIDTH_SU, color, alpha)

const DETAILS: Partial<Record<CueLook, Detail>> = {
  area: (painter, area, color, alpha) => painter.polygon(rimOf(area), color, alpha * FILL_ALPHA),
  crit: rays(4, 0.3, 1.3),
  kill: innerRing,
  shatter: rays(7, 0.5, 1.2),
  swap: innerRing,
}

export function drawCue(painter: Painter, cue: Cue, progress: number, center: GroundPoint, plain: boolean, steady: boolean): void {
  const grown = steady || still.has(cue.look) ? 1 : GROWTH_FROM + (1 - GROWTH_FROM) * progress
  const area = { ...cue.area, x: center.x, z: center.z, radius: cue.area.radius * grown }
  const color = ELEMENT_COLORS[cue.element]
  const alpha = RIM_ALPHA * (1 - progress ** 2)
  if (!plain) DETAILS[cue.look]?.(painter, area, color, alpha)
  painter.outline(rimOf(area), RIM_WIDTH_SU, color, alpha)
}

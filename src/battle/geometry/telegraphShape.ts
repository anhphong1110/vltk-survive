import { TELEGRAPH_KINDS, type TelegraphKind } from '../../contracts/combat.ts'
import type { Point } from '../../art/point.ts'
import type { TelegraphBuffer } from '../../contracts/snapshot.ts'
import { toStage, type GroundPoint } from '../../shell/groundProjection.ts'

const ARC_STEP = Math.PI / 32
const FULL_TURN = Math.PI * 2

export interface GroundShape {
  kind: TelegraphKind
  x: number
  z: number
  facing: number
  extentA: number
  extentB: number
}

export interface Bounds {
  left: number
  right: number
  top: number
  bottom: number
}

export function shapeAt(telegraphs: Readonly<TelegraphBuffer>, index: number): GroundShape {
  return {
    kind: TELEGRAPH_KINDS[telegraphs.shapeIndex[index]!]!,
    x: telegraphs.x[index]!,
    z: telegraphs.z[index]!,
    facing: telegraphs.facingRadians[index]!,
    extentA: telegraphs.extentA[index]!,
    extentB: telegraphs.extentB[index]!,
  }
}

export function shapePatches(shape: GroundShape, progress = 1): GroundPoint[][] {
  if (progress <= 0) return []
  const { kind, extentA, extentB, facing } = shape
  if (kind === 'circle') return [circle(shape, extentA * progress)]
  if (kind === 'ring') return ringQuads(shape, extentA, extentA + (extentB - extentA) * progress)
  if (kind === 'cone') {
    const sector = arc(shape, extentA * progress, facing - extentB, extentB * 2)
    return [[{ x: shape.x, z: shape.z }, ...sector]]
  }
  return [strip(shape, extentA * progress, extentB)]
}

export function shapeEdges(shape: GroundShape): GroundPoint[][] {
  if (shape.kind === 'ring') return [circle(shape, shape.extentA), circle(shape, shape.extentB)]
  return shapePatches(shape)
}

export const shapeBounds = (shape: GroundShape): Bounds =>
  boundsOf(shapeEdges(shape).map((edge) => edge.map(({ x, z }) => toStage(x, z))))

export function boundsOf(outlines: readonly Point[][]): Bounds {
  const bounds = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity }
  for (const outline of outlines) {
    for (const { x, y } of outline) {
      if (x < bounds.left) bounds.left = x
      if (x > bounds.right) bounds.right = x
      if (y < bounds.top) bounds.top = y
      if (y > bounds.bottom) bounds.bottom = y
    }
  }
  return bounds
}

function arc({ x, z }: GroundShape, radius: number, from: number, sweep: number): GroundPoint[] {
  const steps = Math.max(1, Math.ceil(sweep / ARC_STEP))
  const points: GroundPoint[] = []
  for (let index = 0; index <= steps; index++) {
    const angle = from + (sweep * index) / steps
    points.push({ x: x + Math.cos(angle) * radius, z: z + Math.sin(angle) * radius })
  }
  return points
}

function circle(shape: GroundShape, radius: number): GroundPoint[] {
  return arc(shape, radius, 0, FULL_TURN).slice(1)
}

function ringQuads(shape: GroundShape, inner: number, outer: number): GroundPoint[][] {
  const near = arc(shape, inner, 0, FULL_TURN)
  const far = arc(shape, outer, 0, FULL_TURN)
  return near.slice(1).map((point, index) => [near[index]!, far[index]!, far[index + 1]!, point])
}

function strip({ x, z, facing }: GroundShape, length: number, halfWidth: number): GroundPoint[] {
  const along = { x: Math.cos(facing) * length, z: Math.sin(facing) * length }
  const side = { x: -Math.sin(facing) * halfWidth, z: Math.cos(facing) * halfWidth }
  return [
    { x: x + side.x, z: z + side.z },
    { x: x + side.x + along.x, z: z + side.z + along.z },
    { x: x - side.x + along.x, z: z - side.z + along.z },
    { x: x - side.x, z: z - side.z },
  ]
}

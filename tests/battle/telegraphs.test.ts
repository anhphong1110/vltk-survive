import { describe, expect, test } from 'vitest'
import { createTelegraphPainter } from '../../src/battle/draw/telegraphs.ts'
import { boundsOf, shapeAt, shapeEdges, shapePatches, type GroundShape } from '../../src/battle/geometry/telegraphShape.ts'
import { TELEGRAPH_KINDS } from '../../src/contracts/combat.ts'
import { createRng, seedRngState } from '../../src/contracts/rng.ts'
import { createWorldSnapshot, type WorldSnapshot } from '../../src/contracts/snapshot.ts'
import { DEPTH_SCALE, toStage, type GroundPoint } from '../../src/shell/groundProjection.ts'
import { isInsideCone, isInsideLine } from '../../src/sim/combat/shapes.ts'
import type { SimRuntime } from '../../src/sim/state.ts'
import { isHeroInTelegraph } from '../../src/sim/systems/areaSystem.ts'
import { HERO_RADIUS_SU } from '../../src/sim/systems/heroSystem.ts'
import { recordLayers, type Drawn } from './recorder.ts'

const FACINGS = [0, 2.1, -2.8]
const SAMPLES = 400
const EDGE_SU = 1

type Extents = Pick<GroundShape, 'kind' | 'extentA' | 'extentB'>

const stageEdges = (shape: GroundShape) => shapeEdges(shape).map((edge) => edge.map(({ x, z }) => toStage(x, z)))
const stageBounds = (shape: GroundShape) => boundsOf(stageEdges(shape))

const SHAPES: readonly Extents[] = [
  { kind: 'circle', extentA: 110, extentB: 0 },
  { kind: 'circle', extentA: 540, extentB: 0 },
  { kind: 'ring', extentA: 100, extentB: 260 },
  { kind: 'cone', extentA: 230, extentB: 0.28 },
  { kind: 'cone', extentA: 360, extentB: 0.95 },
  { kind: 'line', extentA: 260, extentB: 34 },
]

function ruleHits({ kind, x, z, facing, extentA, extentB }: GroundShape, point: GroundPoint): boolean {
  const dx = point.x - x
  const dz = point.z - z
  const distance = Math.hypot(dx, dz)
  if (kind === 'circle') return distance <= extentA
  if (kind === 'ring') return distance >= extentA && distance <= extentB
  if (kind === 'cone') return distance <= extentA && isInsideCone(dx, dz, facing, extentB)
  return isInsideLine(dx, dz, facing, extentA, extentB)
}

function nearEdge(shape: GroundShape, point: GroundPoint): boolean {
  const here = ruleHits(shape, point)
  return Array.from({ length: 32 }, (_, index) => (index / 32) * Math.PI * 2).some(
    (angle) => ruleHits(shape, { x: point.x + Math.cos(angle) * EDGE_SU, z: point.z + Math.sin(angle) * EDGE_SU }) !== here,
  )
}

function contains(polygon: readonly GroundPoint[], { x, z }: GroundPoint): boolean {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i]!
    const b = polygon[j]!
    if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) inside = !inside
  }
  return inside
}

function samplesAround(shape: GroundShape): GroundPoint[] {
  const rng = createRng(seedRngState(7, 'combat'))
  const reach = shape.kind === 'ring' ? shape.extentB : shape.extentA
  const along = shape.kind === 'line' ? reach / 2 : 0
  const half = shape.kind === 'line' ? reach * 0.6 : reach * 1.15
  const offset = () => (rng.nextFloat() * 2 - 1) * half
  return Array.from({ length: SAMPLES }, () => ({
    x: shape.x + Math.cos(shape.facing) * along + offset(),
    z: shape.z + Math.sin(shape.facing) * along + offset(),
  }))
}

describe('telegraph shapes', () => {
  test.each(SHAPES)('$kind $extentA/$extentB covers exactly what the rule hits', (extents) => {
    for (const facing of FACINGS) {
      const shape: GroundShape = { ...extents, x: 40, z: -30, facing }
      const patches = shapePatches(shape)
      const judged = samplesAround(shape).filter((point) => !nearEdge(shape, point))

      const wrong = judged.filter((point) => patches.some((patch) => contains(patch, point)) !== ruleHits(shape, point))

      expect(wrong).toEqual([])
      expect(judged.filter((point) => ruleHits(shape, point)).length).toBeGreaterThan(10)
      expect(judged.filter((point) => !ruleHits(shape, point)).length).toBeGreaterThan(10)
    }
  })

  test('a line starts at its origin and runs along its facing', () => {
    const [patch] = shapePatches({ kind: 'line', x: 10, z: 20, facing: Math.PI, extentA: 200, extentB: 15 })
    const xs = patch!.map(({ x }) => x)
    expect(Math.max(...xs)).toBeCloseTo(10)
    expect(Math.min(...xs)).toBeCloseTo(-190)
  })

  test('squeezes a circle into a 0.69 ellipse', () => {
    const { left, right, top, bottom } = stageBounds({ kind: 'circle', x: 0, z: 0, facing: 0, extentA: 100, extentB: 0 })
    expect(right - left).toBeCloseTo(200, 0)
    expect(bottom - top).toBeCloseTo(138, 0)
  })

  test('fills circles and cones from the centre, rings from inside out and lines from origin to tip', () => {
    const origin = { x: 0, z: 0, facing: 0 }
    const distances = (extents: Extents) =>
      shapePatches({ ...origin, ...extents }, 0.5)
        .flat()
        .map(({ x, z }) => Math.hypot(x, z))

    expect(Math.max(...distances({ kind: 'circle', extentA: 100, extentB: 0 }))).toBeCloseTo(50)
    expect(Math.max(...distances({ kind: 'cone', extentA: 100, extentB: 0.5 }))).toBeCloseTo(50)
    const ring = distances({ kind: 'ring', extentA: 100, extentB: 200 })
    expect([Math.min(...ring), Math.max(...ring)]).toEqual([expect.closeTo(100), expect.closeTo(150)])
    const line = shapePatches({ ...origin, kind: 'line', extentA: 200, extentB: 15 }, 0.5).flat()
    expect([Math.min(...line.map(({ x }) => x)), Math.max(...line.map(({ x }) => x))]).toEqual([0, 100])
  })

  test('has nothing filled before the wind-up starts', () => {
    for (const extents of SHAPES) expect(shapePatches({ ...extents, x: 0, z: 0, facing: 0 }, 0)).toEqual([])
  })

  test('keeps a cone with no width on finite points', () => {
    const shape: GroundShape = { kind: 'cone', x: 10, z: 20, facing: 0, extentA: 100, extentB: 0 }
    const coordinates = [...shapePatches(shape), ...shapeEdges(shape)].flat().flatMap(({ x, z }) => [x, z])

    expect(coordinates.every(Number.isFinite)).toBe(true)
    expect(stageBounds(shape).right).toBeCloseTo(110)
  })
})

interface Mark extends Extents {
  x?: number
  z?: number
  facing?: number
  progress?: number
  strikes?: number
}

const worldOf = (...marks: Mark[]): WorldSnapshot => {
  const world = createWorldSnapshot()
  const { telegraphs } = world
  telegraphs.count = marks.length
  marks.forEach((mark, slot) => {
    telegraphs.shapeIndex[slot] = TELEGRAPH_KINDS.indexOf(mark.kind)
    telegraphs.x[slot] = mark.x ?? 0
    telegraphs.z[slot] = mark.z ?? 0
    telegraphs.facingRadians[slot] = mark.facing ?? 0
    telegraphs.extentA[slot] = mark.extentA
    telegraphs.extentB[slot] = mark.extentB
    telegraphs.progress[slot] = mark.progress ?? 0
    telegraphs.strikes[slot] = mark.strikes ?? 1
  })
  return world
}

const drawTelegraphs = createTelegraphPainter()

const draw = (world: WorldSnapshot) => {
  const recorded = recordLayers()
  const bounds = drawTelegraphs(recorded.layers, world.telegraphs)
  return { ...recorded, bounds, marks: recorded.drawn('telegraphs') }
}

type Outline = Extract<Drawn, { kind: 'outline' }>

const outlines = (drawn: readonly Drawn[]) => drawn.filter((item): item is Outline => item.kind === 'outline')
const alphas = (drawn: readonly Drawn[]) => drawn.map((item) => ('alpha' in item ? item.alpha : 1))

describe('drawn telegraphs', () => {
  test('reads each shape from the buffer', () => {
    const world = worldOf({ kind: 'ring', extentA: 50, extentB: 130, x: 5, z: 6, facing: 1 })

    expect(shapeAt(world.telegraphs, 0)).toEqual({ kind: 'ring', x: 5, z: 6, facing: 1, extentA: 50, extentB: 130 })
  })

  test('shows the whole edge, projected, before anything has filled', () => {
    for (const extents of SHAPES) {
      const world = worldOf({ ...extents, x: 40, z: -30, facing: 2.1, progress: 0 })
      const edges = stageEdges(shapeAt(world.telegraphs, 0))

      const drawn = outlines(draw(world).marks)

      for (const edge of edges) expect(drawn.map(({ points }) => points)).toContainEqual(edge)
    }
  })

  test('draws a harmless warning fainter than a striking one', () => {
    for (const extents of SHAPES) {
      const harmless = alphas(draw(worldOf({ ...extents, progress: 0.5, strikes: 0 })).marks)
      const striking = alphas(draw(worldOf({ ...extents, progress: 0.5, strikes: 1 })).marks)

      expect(harmless).toHaveLength(striking.length)
      harmless.forEach((alpha, index) => expect(alpha).toBeLessThan(striking[index]!))
    }
  })

  test('draws the most advanced warning first, under the newer ones', () => {
    const at = (x: number, progress: number): Mark => ({ kind: 'circle', extentA: 20, extentB: 0, x, progress })

    const order = outlines(draw(worldOf(at(0, 0.2), at(1000, 0.9), at(2000, 0.5))).marks).map(
      ({ points }) => Math.round(points[0]!.x / 1000),
    )

    expect([...new Set(order)]).toEqual([1, 2, 0])
  })

  test('follows a warning that moves within its slot', () => {
    const world = worldOf({ kind: 'circle', extentA: 100, extentB: 0 })
    draw(world)
    world.telegraphs.x[0] = 500

    const { bounds, marks } = draw(world)

    expect(bounds[0]!.left).toBeCloseTo(400)
    expect(Math.min(...outlines(marks).flatMap(({ points }) => points.map(({ x }) => x)))).toBeCloseTo(400)
  })

  test('keeps to the telegraph layer and reports each warning’s stage bounds', () => {
    const world = worldOf(
      { kind: 'circle', extentA: 100, extentB: 0, x: 200, z: 100 },
      { kind: 'line', extentA: 260, extentB: 30, facing: 2.1 },
    )

    const { drawn, bounds } = draw(world)

    expect(drawn('hostileFields')).toEqual([])
    expect(bounds).toEqual([stageBounds(shapeAt(world.telegraphs, 0)), stageBounds(shapeAt(world.telegraphs, 1))])
    expect(bounds[0]!.left).toBeCloseTo(100)
    expect(bounds[0]!.top).toBeCloseTo(0)
  })
})

describe('drawn reach against the rule that hits', () => {
  const heroAt = (world: WorldSnapshot, x: number, z: number) =>
    isHeroInTelegraph({ snapshot: { hero: { x, z } }, telegraphs: { buffer: world.telegraphs } } as unknown as SimRuntime, 0)
  const drawnEdge = (world: WorldSnapshot) =>
    outlines(draw(world).marks)
      .flatMap(({ points }) => points)
      .map(({ x, y }) => ({ x, z: y / DEPTH_SCALE }))

  const touching = HERO_RADIUS_SU - 0.5
  const clear = HERO_RADIUS_SU + 0.5

  test.each([
    { kind: 'circle', extentA: 100, extentB: 0 },
    { kind: 'cone', extentA: 230, extentB: 0.5 },
    { kind: 'ring', extentA: 100, extentB: 260 },
  ] as const)('a hero ring touching the far edge of a $kind is hit, one just clear is not', (extents) => {
    const world = worldOf(extents)
    const far = Math.max(...drawnEdge(world).map(({ x }) => x))

    expect(heroAt(world, far + touching, 0)).toBe(true)
    expect(heroAt(world, far + clear, 0)).toBe(false)
  })

  test('the same holds for the inner edge of a ring', () => {
    const world = worldOf({ kind: 'ring', extentA: 100, extentB: 260 })
    const inner = Math.min(...drawnEdge(world).map(({ x, z }) => Math.hypot(x, z)))

    expect(heroAt(world, inner - touching, 0)).toBe(true)
    expect(heroAt(world, inner - clear, 0)).toBe(false)
  })

  test('the same holds for the sides of a line', () => {
    const world = worldOf({ kind: 'line', extentA: 260, extentB: 30 })
    const side = Math.max(...drawnEdge(world).map(({ z }) => z))

    expect(heroAt(world, 130, side + touching)).toBe(true)
    expect(heroAt(world, 130, side + clear)).toBe(false)
  })
})

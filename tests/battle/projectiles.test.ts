import { describe, expect, test } from 'vitest'
import { drawProjectiles } from '../../src/battle/draw/projectiles.ts'
import { LAYER_ORDER, type LayerName } from '../../src/battle/layers.ts'
import { ELEMENTS } from '../../src/contracts/elements.ts'
import { createWorldSnapshot } from '../../src/contracts/snapshot.ts'
import { DEPTH_SCALE, stageAngleOfGround } from '../../src/shell/groundProjection.ts'
import { recordLayers, type Drawn } from './recorder.ts'

interface Shot {
  x?: number
  z?: number
  previousX?: number
  radius?: number
  facing?: number
  hostile?: boolean
  passive?: boolean
  element?: number
}

const paint = (shot: Shot, alpha = 1) => {
  const world = createWorldSnapshot()
  const { projectiles } = world
  const { x = 0, z = 0, previousX = x, radius = 6 } = shot
  projectiles.count = 1
  projectiles.x[0] = x
  projectiles.previousX[0] = previousX
  projectiles.z[0] = projectiles.previousZ[0] = z
  projectiles.radius[0] = radius
  projectiles.facingRadians[0] = shot.facing ?? 0
  projectiles.hostile[0] = shot.hostile ? 1 : 0
  projectiles.passive[0] = shot.passive ? 1 : 0
  projectiles.elementIndex[0] = shot.element ?? 0
  const recorded = recordLayers()
  drawProjectiles(recorded.layers, world, alpha, 0)
  return recorded
}

const INK = 0x14110f

type Shape = Extract<Drawn, { kind: 'shape' }>

const shapes = (drawn: readonly Drawn[]) => drawn.filter((item): item is Shape => item.kind === 'shape')
const flying = (shot: Shot, alpha = 1) =>
  shapes(paint(shot, alpha).drawn(shot.hostile ? 'hostileShots' : 'projectiles'))
const bodyColour = (shot: Shot) =>
  flying(shot)
    .filter((item) => item.color !== INK)
    .sort((a, b) => b.width * b.height - a.width * a.height)[0]!.color
const head = (shot: Shot, alpha = 1) => flying(shot, alpha).find((item) => item.shape === 'diamond')!

describe('projectiles', () => {
  test('draws hostile shots above every effect of ours, leaving the hero’s shots where they were', () => {
    const at = (name: LayerName) => LAYER_ORDER.indexOf(name)

    expect(paint({ hostile: true }).drawn('hostileShots')).not.toEqual([])
    expect(paint({ hostile: true }).drawn('projectiles')).toEqual([])
    expect(paint({}).drawn('projectiles')).not.toEqual([])
    expect(paint({}).drawn('hostileShots')).toEqual([])
    for (const ours of ['figures', 'projectiles', 'air', 'airGlow'] as const) {
      expect(at('hostileShots'), ours).toBeGreaterThan(at(ours))
    }
  })

  test('does not draw a passive carrier with no radius', () => {
    const recorded = paint({ passive: true, radius: 0 })

    expect(recorded.drawn('projectiles')).toEqual([])
    expect(recorded.drawn('shadows')).toEqual([])
  })

  test('draws a passive blade that has a size', () => {
    expect(paint({ passive: true, radius: 14 }).drawn('projectiles')).not.toEqual([])
  })

  test('grounds hostile shots with a shadow and keeps their colour apart from the hero’s', () => {
    const hostile = paint({ x: 30, z: 100, hostile: true })

    expect(shapes(hostile.drawn('shadows'))[0]).toMatchObject({ x: 30, y: 100 * DEPTH_SCALE })
    expect(paint({ x: 30, z: 100 }).drawn('shadows')).toEqual([])
    for (let element = 0; element < ELEMENTS.length; element++) {
      expect(bodyColour({ hostile: true, element })).not.toBe(bodyColour({ element }))
    }
  })

  test('flies above the interpolated ground position along its compressed heading', () => {
    const shot = head({ x: 100, z: 100, previousX: 0, facing: Math.PI / 4 }, 0.5)

    expect(shot.x).toBe(50)
    expect(shot.y).toBeLessThan(100 * DEPTH_SCALE)
    expect(shot.angle).toBeCloseTo(stageAngleOfGround(Math.PI / 4))
  })

  test('grows with its hit radius', () => {
    expect(head({ radius: 14 }).width).toBeGreaterThan(head({ radius: 7 }).width)
  })
})

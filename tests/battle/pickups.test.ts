import { describe, expect, test } from 'vitest'
import { drawPickups } from '../../src/battle/draw/pickups.ts'
import { GEAR_RARITIES } from '../../src/contracts/gear.ts'
import { createWorldSnapshot } from '../../src/contracts/snapshot.ts'
import { PICKUP_KINDS } from '../../src/contracts/simEvents.ts'
import { DEPTH_SCALE } from '../../src/shell/groundProjection.ts'
import { createWorstCaseWorld } from '../unit/render.fixtures.ts'
import { recordLayers, type Drawn } from './recorder.ts'

const INK = 0x14110f

type Shape = Extract<Drawn, { kind: 'shape' }>

const paint = (kind: (typeof PICKUP_KINDS)[number], rarity = 0) => {
  const world = createWorldSnapshot()
  world.pickups.count = 1
  world.pickups.pickupKindIndex[0] = PICKUP_KINDS.indexOf(kind)
  world.pickups.rarityIndex[0] = rarity
  world.pickups.x[0] = 120
  world.pickups.z[0] = 200
  const recorded = recordLayers()
  drawPickups(recorded.layers, world.pickups, 0)
  return recorded.drawn('pickups') as readonly Shape[]
}

const sixKinds = () => [
  paint('xp'),
  paint('gold'),
  ...GEAR_RARITIES.map((_, rarity) => paint('gear', rarity)),
]

const silhouette = (drawn: readonly Shape[]) =>
  drawn.map(({ shape, x, y, width, height, angle }) => [shape, x - drawn[0]!.x, y - drawn[0]!.y, width, height, angle].join()).join('|')

const colour = (drawn: readonly Shape[]) => drawn.find((item) => item.color !== INK)!.color

describe('pickups', () => {
  test('gives all six kinds their own silhouette, not just their own colour', () => {
    expect(new Set(sixKinds().map(silhouette)).size).toBe(6)
  })

  test('colours gems by rarity and keeps xp and gold apart from common gear', () => {
    expect(new Set(sixKinds().map(colour)).size).toBe(6)
  })

  test('lies on the ground where it dropped', () => {
    for (const drawn of sixKinds()) {
      for (const { x, y } of drawn) {
        expect(Math.abs(x - 120)).toBeLessThan(12)
        expect(Math.abs(y - (200 * DEPTH_SCALE - 14))).toBeLessThan(12)
      }
    }
  })

  test('draws every pickup on a crowded floor', () => {
    const { pickups } = createWorstCaseWorld()
    const recorded = recordLayers()

    drawPickups(recorded.layers, pickups, 0)

    expect(recorded.drawn('pickups').length).toBeGreaterThanOrEqual(pickups.count)
  })
})

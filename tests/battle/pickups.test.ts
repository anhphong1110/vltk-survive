import { describe, expect, test } from 'vitest'
import { iconFile } from '../../src/art/iconIndex.ts'
import { drawPickups } from '../../src/battle/draw/pickups.ts'
import { GEAR_RARITIES } from '../../src/contracts/gear.ts'
import { createWorldSnapshot } from '../../src/contracts/snapshot.ts'
import { PICKUP_KINDS } from '../../src/contracts/simEvents.ts'
import { DEPTH_SCALE } from '../../src/shell/groundProjection.ts'
import { createWorstCaseWorld } from '../unit/render.fixtures.ts'
import { recordLayers, type Drawn } from './recorder.ts'

const INK = 0x14110f

type Shape = Extract<Drawn, { kind: 'shape' }>
type Sprite = Extract<Drawn, { kind: 'sprite' }>

const isShape = (item: Drawn): item is Shape => item.kind === 'shape'
const isSprite = (item: Drawn): item is Sprite => item.kind === 'sprite'

const paint = (kind: (typeof PICKUP_KINDS)[number], rarity = 0) => {
  const world = createWorldSnapshot()
  world.pickups.count = 1
  world.pickups.pickupKindIndex[0] = PICKUP_KINDS.indexOf(kind)
  world.pickups.rarityIndex[0] = rarity
  world.pickups.x[0] = 120
  world.pickups.z[0] = 200
  const recorded = recordLayers()
  drawPickups(recorded.layers, world.pickups, 0)
  return recorded.drawn('pickups')
}

const gearTiers = () => GEAR_RARITIES.map((_, rarity) => paint('gear', rarity))

const sixKinds = () => [paint('xp'), paint('gold'), ...gearTiers()]

const silhouette = (drawn: readonly Drawn[]) => {
  const [first] = drawn.filter(isSprite)
  return drawn.map((item) => {
    if (isSprite(item)) return [item.key, item.options.width, item.options.height].join()
    if (!isShape(item)) return item.kind
    return [item.shape, item.x - first!.x, item.y - first!.y, item.width, item.height, item.angle].join()
  }).join('|')
}

const badge = (drawn: readonly Drawn[]) => drawn.filter(isShape)

const colour = (drawn: readonly Drawn[]) => badge(drawn).find((item) => item.color !== INK)!.color

describe('pickups', () => {
  test('paints each kind with its own icon', () => {
    for (const kind of PICKUP_KINDS) {
      expect(paint(kind).filter(isSprite)).toMatchObject([{ key: iconFile({ group: 'pickup', id: kind }), frame: '__BASE' }])
    }
  })

  test('gives all six kinds their own silhouette, not just their own colour', () => {
    expect(new Set(sixKinds().map(silhouette)).size).toBe(6)
  })

  test('badges dropped gear with a shape and a colour for each rarity', () => {
    const tiers = gearTiers()
    expect(new Set(tiers.map((drawn) => silhouette(drawn))).size).toBe(4)
    expect(new Set(tiers.map(colour)).size).toBe(4)
    expect(tiers.every((drawn) => isSprite(drawn[0]!))).toBe(true)
  })

  test('lies on the ground where it dropped', () => {
    for (const drawn of sixKinds()) {
      for (const { x, y } of [...drawn.filter(isShape), ...drawn.filter(isSprite)]) {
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

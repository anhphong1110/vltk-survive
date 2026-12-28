import { describe, expect, test } from 'vitest'
import { BOOKS } from '../../src/art/effects/flipbook.ts'
import { ELEMENT_COLORS } from '../../src/art/palette.ts'
import { drawFields } from '../../src/battle/draw/fields.ts'
import { ELEMENTS, type ElementId } from '../../src/contracts/elements.ts'
import { createWorldSnapshot, type EffectKindId, type WorldSnapshot } from '../../src/contracts/snapshot.ts'
import { DEPTH_SCALE } from '../../src/shell/groundProjection.ts'
import { updateFields } from '../../src/sim/systems/areaSystem.ts'
import { HERO_RADIUS_SU } from '../../src/sim/systems/heroSystem.ts'
import { createGearArena } from '../unit/legendary.harness.ts'
import { recordLayers, type Drawn } from './recorder.ts'

interface Area {
  kind: EffectKindId
  radius?: number
  x?: number
  z?: number
  hostile?: boolean
  element?: ElementId
}

const worldOf = (...areas: Area[]): WorldSnapshot => {
  const world = createWorldSnapshot()
  world.effectKinds = areas.map(({ kind }) => kind)
  const { fields } = world
  fields.count = areas.length
  areas.forEach(({ radius = 80, x = 0, z = 0, hostile = false, element = 'kim' }, slot) => {
    fields.kindIndex[slot] = slot
    fields.radius[slot] = radius
    fields.x[slot] = x
    fields.z[slot] = z
    fields.hostile[slot] = hostile ? 1 : 0
    fields.elementIndex[slot] = ELEMENTS.indexOf(element)
    fields.remainingRatio[slot] = 1
  })
  return world
}

const draw = (world: WorldSnapshot, nowMs = 0) => {
  const recorded = recordLayers()
  drawFields(recorded.layers, world, nowMs)
  return recorded
}

type Polygon = Extract<Drawn, { kind: 'polygon' }>
type Sprite = Extract<Drawn, { kind: 'sprite' }>

const polygons = (drawn: readonly Drawn[]) => drawn.filter((item): item is Polygon => item.kind === 'polygon')
const sprites = (drawn: readonly Drawn[]) => drawn.filter((item): item is Sprite => item.kind === 'sprite')

const extent = ({ points }: Polygon) => {
  const xs = points.map(({ x }) => x)
  const ys = points.map(({ y }) => y)
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) }
}

describe('ground fields', () => {
  test('puts enemy areas above the hero’s own', () => {
    const own = draw(worldOf({ kind: 'loiTrong' }))
    const theirs = draw(worldOf({ kind: 'enemy:hoaBinh', hostile: true }))

    expect(own.drawn('playerFields')).not.toEqual([])
    expect(own.drawn('hostileFields')).toEqual([])
    expect(theirs.drawn('hostileFields')).not.toEqual([])
    expect(theirs.drawn('playerFields')).toEqual([])
  })

  test('draws an element-coloured ellipse exactly as wide as the field radius', () => {
    const [fill] = polygons(draw(worldOf({ kind: 'loiTrong', radius: 90, x: 30, z: 100, element: 'tho' })).drawn('playerFields'))

    const { left, right, top, bottom } = extent(fill!)

    expect(fill!.color).toBe(ELEMENT_COLORS.tho)
    expect([left, right]).toEqual([expect.closeTo(-60), expect.closeTo(120)])
    expect([top, bottom]).toEqual([expect.closeTo(10 * DEPTH_SCALE), expect.closeTo(190 * DEPTH_SCALE)])
  })

  test('draws an enemy field as far as the sim reaches once the hero ring is added', () => {
    const { rt } = createGearArena()
    const { fields, snapshot } = rt
    const { hero } = snapshot
    const slot = fields.add()
    fields.buffer.radius[slot] = 90
    fields.buffer.hostile[slot] = 1
    fields.lifeSeconds[slot] = fields.durationSeconds[slot] = 100
    fields.tickSeconds[slot] = 100
    fields.damage[slot] = 10
    const [fill] = polygons(draw(worldOf({ kind: 'enemy:hoaBinh', hostile: true, radius: 90 })).drawn('hostileFields'))
    const reach = extent(fill!).right + HERO_RADIUS_SU
    const hurtAt = (distance: number) => {
      fields.buffer.x[slot] = hero.x - distance
      fields.buffer.z[slot] = hero.z
      fields.tickTimer[slot] = 0
      const before = hero.hp
      updateFields(rt)
      return hero.hp < before
    }

    expect(hurtAt(reach + 0.1)).toBe(false)
    expect(hurtAt(reach - 0.1)).toBe(true)
  })

  test.each([
    ['tranPhu', BOOKS.array],
    ['thienLoiVong', BOOKS.arrayJade],
  ] as const)('lays the %s array so its painted circle meets the radius', (kind, book) => {
    const [art] = sprites(draw(worldOf({ kind, radius: 110, x: 30, z: 100 })).drawn('playerFields'))

    expect(art).toMatchObject({ key: book.key, x: 30, y: 100 * DEPTH_SCALE })
    expect((art!.options.width! * 360) / book.width).toBeCloseTo(220)
    expect((art!.options.height! * 258) / book.height).toBeCloseTo(220 * DEPTH_SCALE)
  })

  test('animates the array within its frames', () => {
    const frameAt = (nowMs: number) => sprites(draw(worldOf({ kind: 'tranPhu' }), nowMs).drawn('playerFields'))[0]!.frame
    const frames = Array.from({ length: 100 }, (_, index) => frameAt(index * 50) as number)

    expect(new Set(frames).size).toBe(BOOKS.array.frames)
    expect(Math.max(...frames)).toBe(BOOKS.array.frames - 1)
  })

  test('never lays the array for an enemy', () => {
    expect(sprites(draw(worldOf({ kind: 'tranPhu', hostile: true })).drawn('hostileFields'))).toEqual([])
  })

  test('gives every trap its own colour', () => {
    const colours = (['hazard:stake', 'hazard:fire', 'hazard:ice'] as const).map(
      (kind) => polygons(draw(worldOf({ kind, hostile: true })).drawn('hostileFields'))[0]!.color,
    )

    expect(new Set(colours).size).toBe(3)
  })
})

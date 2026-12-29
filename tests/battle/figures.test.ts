import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, test } from 'vitest'
import { foeArt } from '../../src/art/manifest.ts'
import { HIP_ABOVE_FEET, type Pose } from '../../src/art/figures/hero.ts'
import { heroArt, useHeroFrames } from '../../src/art/figures/heroArt.ts'
import { SCARF_COLORS, tintOf } from '../../src/art/palette.ts'
import { drawFigures } from '../../src/battle/draw/figures.ts'
import { foeMotion } from '../../src/battle/draw/foes.ts'
import { ELEMENTS } from '../../src/contracts/elements.ts'
import type { HostileKindId } from '../../src/contracts/enemies.ts'
import { createWorldSnapshot, ENTITY_FLAGS, type WorldSnapshot } from '../../src/contracts/snapshot.ts'
import { DEPTH_SCALE } from '../../src/shell/groundProjection.ts'
import { createWorstCaseWorld } from '../unit/render.fixtures.ts'
import { recordLayers, type Drawn } from './recorder.ts'

const IDLE: Pose = { aim: 2, step: null, motion: 'idle', seconds: 0, tier: 0 }
const KINDS: readonly HostileKindId[] = ['enemy:cuocPhi', 'songDaoHuynhDe', 'voDienTongSu']

beforeAll(() => {
  useHeroFrames('huyenLoi', JSON.parse(readFileSync('public/assets/art/hero/frames.json', 'utf8')))
})

interface Foe {
  x?: number
  z?: number
  previousX?: number
  previousZ?: number
  facing?: number
  flags?: number
  kind?: HostileKindId
  element?: (typeof ELEMENTS)[number]
  radius?: number
  uid?: number
}

const worldOf = (...foes: Foe[]): WorldSnapshot => {
  const world = createWorldSnapshot()
  world.hostileKinds = KINDS
  const { enemies } = world
  enemies.count = foes.length
  foes.forEach((foe, slot) => {
    const { x = 0, z = 0, previousX = x, previousZ = z, kind = 'enemy:cuocPhi', element = 'kim' } = foe
    enemies.uid[slot] = foe.uid ?? slot + 1
    enemies.x[slot] = x
    enemies.z[slot] = z
    enemies.previousX[slot] = previousX
    enemies.previousZ[slot] = previousZ
    enemies.facingRadians[slot] = foe.facing ?? 0
    enemies.flags[slot] = foe.flags ?? 0
    enemies.kindIndex[slot] = KINDS.indexOf(kind)
    enemies.elementIndex[slot] = ELEMENTS.indexOf(element)
    enemies.radius[slot] = foe.radius ?? 16
  })
  return world
}

const draw = (world: WorldSnapshot, alpha = 1, nowMs = 0) => {
  const recorded = recordLayers()
  drawFigures(recorded.layers, world, { art: heroArt('huyenLoi'), pose: IDLE }, alpha, nowMs, { has: () => true })
  return recorded
}

type Sprite = Extract<Drawn, { kind: 'sprite' }>

const sprites = (world: WorldSnapshot, alpha = 1, nowMs = 0) =>
  draw(world, alpha, nowMs).drawn('figures').filter((item): item is Sprite => item.kind === 'sprite')

const bodies = (world: WorldSnapshot, alpha = 1, nowMs = 0) =>
  sprites(world, alpha, nowMs).filter((item) => item.key === 'stage/foes.png' || item.key === 'stage/more.png')

const body = (foe: Foe, alpha = 1, nowMs = 0) => bodies(worldOf(foe), alpha, nowMs)[0]!

describe('foe motion', () => {
  const { stunned, windup, recentlyHit } = ENTITY_FLAGS

  test.each([
    [stunned | windup, 5, 'idle'],
    [windup | recentlyHit, 5, 'windup'],
    [recentlyHit, 5, 'hit'],
    [0, 5, 'run'],
    [0, 0.005, 'idle'],
  ])('flags %i moving %f su is %s', (flags, movedSu, motion) => {
    expect(foeMotion(flags, movedSu)).toBe(motion)
  })
})

describe('figures', () => {
  test('draws figures with larger depth later, hero included', () => {
    const world = worldOf({ z: 100 }, { z: -50 })
    world.hero.z = 10

    const order = sprites(world).map((item) => (typeof item.frame === 'string' ? 'hero' : item.y))

    expect(order.filter((owner, index) => owner !== order[index - 1])).toEqual([
      expect.closeTo(-50 * DEPTH_SCALE, 3),
      'hero',
      expect.closeTo(100 * DEPTH_SCALE, 3),
    ])
  })

  test('puts foe feet exactly on the ground position and the hero hip above it', () => {
    const world = worldOf({ x: 40, z: 100 })
    world.hero.x = -30
    world.hero.z = -20

    const drawn = sprites(world)
    const foe = drawn.find((item) => typeof item.frame === 'number')!
    const hero = drawn.find((item) => typeof item.frame === 'string')!

    expect([foe.x, foe.y]).toEqual([40, 100 * DEPTH_SCALE])
    expect(hero.x).toBe(-30)
    expect(hero.y).toBeCloseTo(-20 * DEPTH_SCALE - HIP_ABOVE_FEET)
  })

  test('draws everyone midway between ticks at half interpolation', () => {
    const world = worldOf({ x: 100, z: 200, previousX: 0, previousZ: 0 })
    world.hero.x = 10
    world.hero.previousX = 30

    const drawn = sprites(world, 0.5)

    expect(drawn.find((item) => typeof item.frame === 'number')).toMatchObject({ x: 50, y: 100 * DEPTH_SCALE })
    expect(drawn.find((item) => typeof item.frame === 'string')).toMatchObject({ x: 20 })
  })

  test('flips a foe that faces left', () => {
    expect(body({ facing: 0 }).options.flip).toBeFalsy()
    expect(body({ facing: Math.PI }).options.flip).toBe(true)
    expect(body({ facing: -Math.PI }).options.flip).toBe(true)
  })

  test('runs through six frames, offset between foes, and stands on frame 0', () => {
    const running = { x: 5, previousX: 0 }
    const frames = [0, 100, 200, 300, 400, 500].map((nowMs) => body(running, 1, nowMs).frame)

    expect(new Set(frames)).toEqual(new Set([0, 1, 2, 3, 4, 5]))
    expect(body({ ...running, uid: 1 }).frame).not.toBe(body({ ...running, uid: 2 }).frame)
    expect(body({}, 1, 300).frame).toBe(0)
  })

  test('leans back when hit, whichever way it faces', () => {
    const hit = body({ flags: ENTITY_FLAGS.recentlyHit, facing: Math.PI })
    const ahead = body({ flags: ENTITY_FLAGS.recentlyHit })

    expect(hit.frame).toBe(0)
    expect(hit.options.angle).toBeCloseTo((14 * Math.PI) / 180)
    expect(ahead.options.angle).toBeCloseTo((-14 * Math.PI) / 180)
  })

  test('draws a split minion at three quarters size', () => {
    const full = body({}).options.scale!

    expect(body({ radius: 12 }).options.scale).toBeCloseTo(full * 0.75)
    expect(body({ radius: 20 }).options.scale).toBeCloseTo(full)
  })

  test('colours the last boss scarf after the element it is using', () => {
    for (const element of ELEMENTS) {
      const mask = sprites(worldOf({ kind: 'voDienTongSu', element })).find((item) => item.key === 'stage/more-accents.png')!
      expect(mask.options.tint).toBe(tintOf(SCARF_COLORS[element]))
    }
  })

  test('gives each twin its own art', () => {
    expect(body({ kind: 'songDaoHuynhDe', element: 'hoa' }).frame).toBe(4 * 6)
    expect(body({ kind: 'songDaoHuynhDe', element: 'thuy' }).frame).toBe(5 * 6)
    expect(body({ kind: 'songDaoHuynhDe', element: 'thuy' }).options.scale).toBeCloseTo(foeArt('songDaoHuynhDe', 'thuy').heightSu / 131)
  })

  test('grounds every figure with a shadow and rings the hero, elites and bosses', () => {
    const world = worldOf({ x: 50 }, { x: 90, flags: ENTITY_FLAGS.elite }, { x: 130, flags: ENTITY_FLAGS.boss })

    const ground = draw(world).drawn('shadows').filter((item) => item.kind === 'shape')

    expect(ground.filter((item) => item.shape === 'disc').map((item) => item.x).sort((a, b) => a - b)).toEqual([0, 50, 90, 130])
    const rings = ground.filter((item) => item.shape === 'ring')
    expect(rings.map((item) => item.x).sort((a, b) => a - b)).toEqual([0, 90, 130])
    expect(new Set(rings.map((item) => item.color)).size).toBe(3)
  })

  test('draws a full arena of foes back to front', () => {
    const world = createWorstCaseWorld()
    for (let slot = 0; slot < world.enemies.count; slot++) world.enemies.z[slot] = ((slot * 37) % 80) - 40

    const feet = bodies(world).map((item) => item.y)

    expect(feet).toHaveLength(world.enemies.capacity)
    expect(feet).toEqual([...feet].sort((a, b) => a - b))
  })
})

import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, test, vi } from 'vitest'
import { BOOKS } from '../../src/art/effects/flipbook.ts'
import { useHeroFrames } from '../../src/art/figures/hero.ts'
import { createPhaserBattleRenderer } from '../../src/battle/phaserBattleRenderer.ts'
import { affixBit } from '../../src/contracts/enemies.ts'
import type { SimEvent } from '../../src/contracts/simEvents.ts'
import { createWorldSnapshot, ENTITY_FLAGS, type WorldSnapshot } from '../../src/contracts/snapshot.ts'
import { recordLayers, type Drawn } from './recorder.ts'

const host = vi.hoisted(() => ({ layers: null as unknown }))

vi.mock('../../src/battle/phaser/host.ts', () => ({
  createPhaserHost: () => ({
    get layers() {
      return host.layers
    },
    visibleImages: 0,
    step() {},
    dispose() {},
  }),
}))

beforeAll(() => {
  useHeroFrames(JSON.parse(readFileSync('public/assets/art/hero/frames.json', 'utf8')))
})

const createRenderer = () => createPhaserBattleRenderer({} as HTMLCanvasElement, () => {})

const render = (renderer: ReturnType<typeof createRenderer>, world: WorldSnapshot, nowMs = 0, interpolation = 1) => {
  const recorded = recordLayers()
  host.layers = recorded.layers
  renderer.render({ world, interpolation }, nowMs)
  return recorded.drawn
}

const elitesAt = (...xs: number[]): WorldSnapshot => {
  const world = createWorldSnapshot()
  world.hostileKinds = ['enemy:cuocPhi']
  const { enemies } = world
  enemies.count = xs.length
  xs.forEach((x, slot) => {
    enemies.uid[slot] = slot + 1
    enemies.x[slot] = enemies.previousX[slot] = x
    enemies.flags[slot] = ENTITY_FLAGS.elite
    enemies.radius[slot] = 16
  })
  enemies.affixMask[0] = affixBit('lienKet')
  return world
}

type Line = Extract<Drawn, { kind: 'line' }>

const tetherEnds = (drawn: (layer: 'status') => Drawn[]) =>
  drawn('status')
    .filter((item): item is Line => item.kind === 'line')
    .map(({ from, to }) => [from.x, to.x])

describe('battle renderer', () => {
  test('draws warnings and ground fields', () => {
    const world = createWorldSnapshot()
    world.effectKinds = ['loiTrong']
    world.telegraphs.count = world.fields.count = 1
    world.telegraphs.extentA[0] = world.fields.radius[0] = 80

    const drawn = render(createRenderer(), world)

    expect(drawn('telegraphs')).not.toEqual([])
    expect(drawn('playerFields')).not.toEqual([])
  })

  test('starts each battle without the last one’s tethers', () => {
    const renderer = createRenderer()
    expect(tetherEnds(render(renderer, elitesAt(0, 200, 100)))).toEqual([[0, 100]])

    expect(tetherEnds(render(renderer, elitesAt(0, 50, 100)))).toEqual([[0, 50]])
  })

  const build = { activeSkills: [], buffSkills: [{ skillId: 'hoTheLoiCuong', level: 1 }] } as const

  const show = (renderer: ReturnType<typeof createRenderer>, world: WorldSnapshot, event: SimEvent, nowMs = 0) =>
    renderer.showEvent(event, world, build, nowMs, 'medium')

  const thunder = (x: number): SimEvent => ({ type: 'skillStrikeLanded', skillId: 'thienTeTanLoi', x, z: 0, radiusScale: 1 })

  test('shows the effects of an event, the first of a new battle included', () => {
    const renderer = createRenderer()
    render(renderer, createWorldSnapshot())
    const world = createWorldSnapshot()
    show(renderer, world, thunder(0))

    const drawn = render(renderer, world)

    expect(drawn('groundEffects')).not.toEqual([])
    expect(drawn('air')).not.toEqual([])
  })

  test('forgets the effects of the last battle', () => {
    const renderer = createRenderer()
    const world = createWorldSnapshot()
    show(renderer, world, thunder(0))
    render(renderer, world)

    const drawn = render(renderer, createWorldSnapshot())

    expect(drawn('groundEffects')).toEqual([])
    expect(drawn('air')).toEqual([])
  })

  test('slides bright effects under the warnings it drew', () => {
    const renderer = createRenderer()
    const world = createWorldSnapshot()
    world.telegraphs.count = 1
    world.telegraphs.extentA[0] = 400
    show(renderer, world, thunder(0))

    const drawn = render(renderer, world)

    expect(drawn('airUnderWarnings')).not.toEqual([])
    expect(drawn('air')).toEqual([])
  })

  test('braces the hero while the thunder guard has time left', () => {
    const renderer = createRenderer()
    const world = createWorldSnapshot()
    show(renderer, world, { type: 'buffEnded', skillId: 'danLoiQuyNguyen' })
    const guards = () => {
      const drawn = render(renderer, world)
      return (['groundEffects', 'air'] as const).map((layer) =>
        drawn(layer).filter((item) => item.kind === 'sprite' && item.key === BOOKS.guardFront.key).length,
      )
    }

    expect(guards()).toEqual([0, 0])
    world.hero.buffRemainingSeconds[0] = 2
    expect(guards().every((count) => count > 0)).toBe(true)
  })

  test('keeps the guard on the hero between two sim steps', () => {
    const renderer = createRenderer()
    const world = createWorldSnapshot()
    show(renderer, world, { type: 'buffEnded', skillId: 'danLoiQuyNguyen' })
    world.hero.buffRemainingSeconds[0] = 2
    world.hero.x = 100

    const drawn = render(renderer, world, 0, 0.5)

    const guardXs = [...drawn('groundEffects'), ...drawn('air')].flatMap((item) =>
      item.kind === 'sprite' && item.key === BOOKS.guardFront.key ? [item.x] : [],
    )
    expect(new Set(guardXs)).toEqual(new Set([50]))
  })

  test('lets one-shot effects finish while the battle clock stands still', () => {
    const renderer = createRenderer()
    const world = createWorldSnapshot()
    show(renderer, world, thunder(0), 10_000)
    expect(render(renderer, world, 10_050)('air')).not.toEqual([])

    const drawn = render(renderer, world, 15_000)

    expect((['groundEffects', 'groundGlow', 'air', 'airGlow'] as const).flatMap((layer) => drawn(layer))).toEqual([])
  })
})

describe('battle renderer frame budget', () => {
  const fight = () => {
    const renderer = createRenderer()
    const world = createWorldSnapshot()
    let nowMs = 0
    const frames = (count: number, frameMs: number, clock: 'moving' | 'still') => {
      for (let index = 0; index < count; index++) {
        nowMs += frameMs
        if (clock === 'moving') world.elapsedSeconds += 1 / 60
        render(renderer, world, nowMs)
      }
    }
    const runsLean = () => {
      const strike: SimEvent = { type: 'skillStrikeLanded', skillId: 'thienTeTanLoi', x: 0, z: 0, radiusScale: 1 }
      renderer.showEvent(strike, world, { activeSkills: [], buffSkills: [] }, nowMs, 'medium')
      const drawn = render(renderer, world, nowMs + 150)
      return !drawn('groundEffects').some((item) => item.kind === 'sprite' && item.key === BOOKS.scorch.key)
    }
    return { frames, runsLean }
  }

  test('sheds extra effects when the fight itself runs slow', () => {
    const { frames, runsLean } = fight()

    frames(60, 30, 'moving')

    expect(runsLean()).toBe(true)
  })

  test('does not count slow menu or pause frames', () => {
    const { frames, runsLean } = fight()
    frames(60, 16, 'moving')

    frames(100, 40, 'still')
    frames(10, 16, 'moving')

    expect(runsLean()).toBe(false)
  })

  test('starts a fresh window after a pause', () => {
    const { frames, runsLean } = fight()
    frames(22, 40, 'moving')

    frames(10, 16, 'still')
    frames(20, 16, 'moving')

    expect(runsLean()).toBe(false)
  })

  test('does not read a high refresh frame without a sim step as a pause', () => {
    const { frames, runsLean } = fight()

    for (let pair = 0; pair < 60; pair++) {
      frames(1, 30, 'moving')
      frames(1, 10, 'still')
    }

    expect(runsLean()).toBe(true)
  })

  test('weighs uneven high refresh frames with and without a sim step alike', () => {
    const { frames, runsLean } = fight()

    for (let pair = 0; pair < 100; pair++) {
      frames(1, 24, 'moving')
      frames(1, 7, 'still')
    }

    expect(runsLean()).toBe(false)
  })

  test('does not let the first frames of a pause tip a nearly full window', () => {
    const { frames, runsLean } = fight()
    frames(54, 19, 'moving')

    frames(3, 16, 'still')
    frames(30, 100, 'still')
    frames(10, 16, 'moving')

    expect(runsLean()).toBe(false)
  })
})

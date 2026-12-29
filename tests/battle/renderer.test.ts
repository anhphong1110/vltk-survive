import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, test, vi } from 'vitest'
import { BOOKS } from '../../src/art/effects/flipbook.ts'
import { useHeroFrames } from '../../src/art/figures/heroArt.ts'
import { createPhaserBattleRenderer } from '../../src/battle/phaserBattleRenderer.ts'
import { affixBit } from '../../src/contracts/enemies.ts'
import type { SimEvent } from '../../src/contracts/simEvents.ts'
import { createWorldSnapshot, ENTITY_FLAGS, type WorldSnapshot } from '../../src/contracts/snapshot.ts'
import { bareBuild } from './bareBuild.ts'
import { recordLayers, type Drawn } from './recorder.ts'

const host = vi.hoisted(() => ({
  layers: null as unknown,
  drawCalls: 0,
  numbers: null as { show(numbers: readonly { text: string; y: number }[]): void } | null,
  asked: [] as { call: string; groups: readonly string[]; keep?: readonly string[] }[],
}))

vi.mock('../../src/battle/phaser/host.ts', () => ({
  createPhaserHost: () => ({
    get layers() {
      return host.layers
    },
    get numbers() {
      return host.numbers
    },
    get drawCalls() {
      return host.drawCalls
    },
    visibleImages: 0,
    art: {
      has: () => false,
      want: (groups: readonly string[], keep: readonly string[]) => host.asked.push({ call: 'want', groups, keep }),
      wantAlso: (groups: readonly string[]) => host.asked.push({ call: 'wantAlso', groups }),
    },
    step() {},
    dispose() {},
  }),
}))

beforeAll(() => {
  useHeroFrames('huyenLoi', JSON.parse(readFileSync('public/assets/art/hero/frames.json', 'utf8')))
  useHeroFrames('lietHoa', JSON.parse(readFileSync('public/assets/art/heroes/toYen/frames.json', 'utf8')))
})

const createRenderer = () => createPhaserBattleRenderer({} as HTMLCanvasElement)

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
  test('asks for the hero and zone of the wave alone, keeps the coming zones and fetches them only when told', () => {
    const renderer = createRenderer()
    host.asked.length = 0

    renderer.prepareWave(7, 'lietHoa')
    expect(host.asked).toEqual([
      { call: 'want', groups: ['common', 'sect:lietHoa', 'zone:trucLam'], keep: ['zone:coTran'] },
    ])

    renderer.prepareAhead(7)
    renderer.prepareSect('huyenLoi')
    expect(host.asked.slice(1)).toEqual([
      { call: 'wantAlso', groups: ['zone:coTran'] },
      { call: 'wantAlso', groups: ['sect:huyenLoi'] },
    ])
  })

  const heroSheets = (drawn: ReturnType<typeof render>) =>
    drawn('figures').flatMap((item) => (item.kind === 'sprite' ? [item.key.replace(/[^/]+$/, '')] : []))

  test('draws each new battle with the hero it was prepared for', () => {
    const renderer = createRenderer()
    renderer.prepareWave(1, 'huyenLoi')
    const first = createWorldSnapshot()
    expect(heroSheets(render(renderer, first))).toEqual(['hero/', 'hero/', 'hero/'])

    renderer.prepareWave(1, 'lietHoa')

    expect(heroSheets(render(renderer, first))).toEqual(['hero/', 'hero/', 'hero/'])
    expect(heroSheets(render(renderer, createWorldSnapshot()))).toEqual(Array(3).fill('heroes/toYen/'))
  })

  test('reports the draws the screen took', () => {
    const renderer = createRenderer()
    host.drawCalls = 7

    render(renderer, createWorldSnapshot())

    expect(renderer.perf.sample().drawCalls).toBe(7)
    host.drawCalls = 0
  })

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

  const build = bareBuild({ buffSkills: [{ skillId: 'hoTheLoiCuong', level: 1 }] })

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

  test.each([
    ['hostile', 1, 'airUnderWarnings', 'air'],
    ['friendly', 0, 'air', 'airUnderWarnings'],
  ] as const)('draws bright effects on the right side of a %s field', (_, hostile, used, unused) => {
    const renderer = createRenderer()
    const world = createWorldSnapshot()
    world.effectKinds = ['hazard:fire']
    world.fields.count = 1
    world.fields.radius[0] = 400
    world.fields.hostile[0] = hostile
    show(renderer, world, thunder(0))

    const drawn = render(renderer, world)

    expect(drawn(used)).not.toEqual([])
    expect(drawn(unused)).toEqual([])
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

  test('lets each comfort option change only its own part of the guard and the effects', () => {
    const drawnWith = (options: { reducedMotion?: boolean; reduceFlash?: boolean }) => {
      const renderer = createRenderer()
      renderer.applyMotionSettings({ graphicsQuality: 'high', screenShake: true, ...options })
      const world = createWorldSnapshot()
      show(renderer, world, thunder(300))
      world.hero.buffRemainingSeconds[0] = 2
      world.elapsedSeconds = 1
      const drawn = render(renderer, world)
      const alphaOf = (key: string) =>
        drawn('air').flatMap((item) => (item.kind === 'sprite' && item.key === key ? [item.options.alpha!] : []))[0]!
      return {
        guard: alphaOf(BOOKS.guardFront.key),
        strike: alphaOf(BOOKS.pillar.key),
        glows: drawn('airGlow').length,
      }
    }
    const plain = drawnWith({})
    const calm = drawnWith({ reducedMotion: true })
    const dim = drawnWith({ reduceFlash: true })

    expect(plain.glows).toBeGreaterThan(0)
    expect(plain.guard).toBeGreaterThan(0)
    expect(calm).toEqual({ guard: plain.guard, strike: plain.strike, glows: 0 })
    expect(dim.guard).toBeCloseTo(plain.guard * 0.35)
    expect(dim.strike).toBeCloseTo(plain.strike * 0.35)
    expect(dim.glows).toBe(0)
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

  test('floats damage numbers that keep the comfort settings and end with the battle', () => {
    let shown: { text: string; y: number }[] = []
    host.numbers = { show: (numbers) => void (shown = numbers.map(({ text, y }) => ({ text, y }))) }
    const renderer = createRenderer()
    renderer.applyMotionSettings({ graphicsQuality: 'low', screenShake: true, reducedMotion: true })
    const world = createWorldSnapshot()
    const struck = (enemyUid: number, critical: boolean): SimEvent =>
      ({ type: 'enemyDamaged', enemyUid, amount: 9, critical, element: 'kim', skillId: null, x: 0, z: 0 })
    show(renderer, world, struck(1, false), 1000)
    show(renderer, world, struck(2, true), 1000)

    render(renderer, world, 1000)
    const first = shown
    render(renderer, world, 1400)

    expect(first.map(({ text }) => text)).toEqual(['9'])
    expect(shown).toEqual(first)

    render(renderer, createWorldSnapshot(), 1400)
    expect(shown).toEqual([])
    host.numbers = null
  })
})

describe('a fallen hero', () => {
  const standing = () => {
    const world = createWorldSnapshot()
    world.hero.hp = world.hero.maxHp = 100
    return world
  }

  const heroCells = (drawn: ReturnType<typeof render>) =>
    drawn('figures').filter((item): item is Extract<Drawn, { kind: 'sprite' }> => item.kind === 'sprite')

  const poseAt = (renderer: ReturnType<typeof createRenderer>, world: WorldSnapshot, nowMs: number) => {
    const [cell] = heroCells(render(renderer, world, nowMs))
    return { y: cell!.y, angle: cell!.options.angle ?? 0, alpha: cell!.options.alpha ?? 1 }
  }

  test('tips over, sinks and fades, and stands again in the next battle', () => {
    const renderer = createRenderer()
    const world = standing()
    const upright = poseAt(renderer, world, 0)
    world.hero.hp = 0

    const starting = poseAt(renderer, world, 1000)
    const falling = poseAt(renderer, world, 1350)
    const down = poseAt(renderer, world, 3000)

    expect(starting).toEqual(upright)
    expect(Math.abs(falling.angle)).toBeGreaterThan(0)
    expect(Math.abs(down.angle)).toBeGreaterThan(Math.abs(falling.angle))
    expect(down.y).toBeGreaterThan(upright.y)
    expect(down.alpha).toBeLessThan(1)
    expect(poseAt(renderer, standing(), 3016)).toEqual(upright)
  })

  test('is already down when motion is reduced', () => {
    const renderer = createRenderer()
    renderer.applyMotionSettings({ graphicsQuality: 'medium', screenShake: true, reducedMotion: true })
    const world = standing()
    world.hero.hp = 0

    expect(Math.abs(poseAt(renderer, world, 0).angle)).toBeGreaterThan(1)
  })

  test('tips away from the way the hero faced', () => {
    const fallFacing = (facing: number) => {
      const renderer = createRenderer()
      renderer.applyMotionSettings({ graphicsQuality: 'medium', screenShake: true, reducedMotion: true })
      const world = standing()
      world.hero.hp = 0
      world.hero.facingRadians = facing
      return poseAt(renderer, world, 0).angle
    }

    expect(fallFacing(0)).toBeLessThan(0)
    expect(fallFacing(Math.PI)).toBeGreaterThan(0)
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
      renderer.showEvent(strike, world, bareBuild(), nowMs, 'medium')
      const drawn = render(renderer, world, nowMs + 150)
      return !drawn('air').some((item) => item.kind === 'sprite' && item.key === BOOKS.burst.key)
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

import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, test, vi } from 'vitest'
import { BOOKS } from '../../src/art/effects/flipbook.ts'
import { sheetFile, type SheetName } from '../../src/art/effects/vfxSheets.ts'
import { useHeroFrames } from '../../src/art/figures/heroArt.ts'
import { createPhaserBattleRenderer } from '../../src/battle/phaserBattleRenderer.ts'
import type { LegendaryEffectId } from '../../src/contracts/gear.ts'
import type { BuffSkillId } from '../../src/contracts/skills.ts'
import { createWorldSnapshot, ENTITY_FLAGS, type WorldSnapshot } from '../../src/contracts/snapshot.ts'
import type { HeroBuild } from '../../src/shell/battleRenderer.ts'
import { bareBuild } from './bareBuild.ts'
import { recordLayers, type Drawn } from './recorder.ts'

const host = vi.hoisted(() => ({ layers: null as unknown }))

vi.mock('../../src/battle/phaser/host.ts', () => ({
  createPhaserHost: () => ({
    get layers() {
      return host.layers
    },
    numbers: null,
    drawCalls: 0,
    visibleImages: 0,
    art: { has: () => false },
    step() {},
    dispose() {},
  }),
}))

beforeAll(() => {
  useHeroFrames('huyenLoi', JSON.parse(readFileSync('public/assets/art/hero/frames.json', 'utf8')))
})

type Sprite = Extract<Drawn, { kind: 'sprite' }>
type Settings = Parameters<ReturnType<typeof createPhaserBattleRenderer>['applyMotionSettings']>[0]

const createRenderer = (settings: Partial<Settings> = {}) => {
  const renderer = createPhaserBattleRenderer({} as HTMLCanvasElement)
  renderer.applyMotionSettings({ graphicsQuality: 'high', screenShake: false, ...settings })
  return renderer
}

const standing = () => {
  const world = createWorldSnapshot()
  world.hero.hp = world.hero.maxHp = 100
  return world
}

const spritesOf = (world: WorldSnapshot, renderer: ReturnType<typeof createRenderer>, nowMs: number, alpha = 1) => {
  const { layers, drawn } = recordLayers()
  host.layers = layers
  renderer.render({ world, interpolation: alpha }, nowMs)
  return (['groundEffects', 'airUnderWarnings', 'air'] as const)
    .flatMap((layer) => drawn(layer))
    .filter((item): item is Sprite => item.kind === 'sprite')
}

const ofSheet = (sprites: readonly Sprite[], sheet: SheetName) => sprites.filter(({ key }) => key === sheetFile(sheet))

const announce = (
  renderer: ReturnType<typeof createRenderer>,
  world: WorldSnapshot,
  build: HeroBuild,
  effectId: LegendaryEffectId,
  nowMs: number,
  times = 1,
) => {
  for (let count = 0; count < times; count++) {
    renderer.showEvent({ type: 'legendaryTriggered', effectId, x: 0, z: 0 }, world, build, nowMs, 'high')
  }
}

describe('burn flames under the effect cap', () => {
  const WIELDER = bareBuild({ gear: { legendaryEffectIds: ['amDuongBoi'], weaponElement: 'hoa' } })

  const burningAt = (...xs: number[]) => {
    const world = standing()
    const { enemies } = world
    enemies.count = xs.length
    xs.forEach((x, slot) => {
      enemies.uid[slot] = slot + 1
      enemies.x[slot] = enemies.previousX[slot] = x
      enemies.flags[slot] = ENTITY_FLAGS.burning
    })
    return world
  }

  const flamesAt = (world: WorldSnapshot, renderer: ReturnType<typeof createRenderer>, nowMs: number, alpha = 1) => {
    const xs = ofSheet(spritesOf(world, renderer, nowMs, alpha), 'fire/burning').map(({ x }) => x)
    return [...new Set(xs)].sort((a, b) => a - b)
  }

  const fight = (...xs: number[]) => {
    const renderer = createRenderer()
    const world = burningAt(...xs)
    const flood = (times: number, nowMs: number) => announce(renderer, world, WIELDER, 'muLongHac', nowMs, times)
    flood(1, -5000)
    return { renderer, world, flood }
  }

  test('come back once other effects free their slots', () => {
    const { renderer, world, flood } = fight(400, 100, 250)
    expect(flamesAt(world, renderer, 0)).toEqual([100, 250, 400])

    flood(200, 10)

    expect(flamesAt(world, renderer, 20)).toEqual([])
    expect(flamesAt(world, renderer, 2000)).toEqual([100, 250, 400])
  })

  test('take only the slots left under 140, nearest the hero first', () => {
    const { renderer, world, flood } = fight(400, 100, 250)
    flood(138, 10)

    expect(flamesAt(world, renderer, 20)).toEqual([100, 250])
    expect(renderer.perf.effectLoad).toEqual({ lean: false, effects: 140, flames: 2 })
    expect(ofSheet(spritesOf(world, renderer, 30), 'thunder/feather').length).toBeGreaterThanOrEqual(138)
  })

  test('follow the drawn foe between two sim steps', () => {
    const { renderer, world } = fight(200)
    world.enemies.previousX[0] = 100

    expect(flamesAt(world, renderer, 0, 0.5)).toEqual([150])
  })

  test.each([{ reducedMotion: true }, { graphicsQuality: 'low' as const }])('stay dark with %o', (settings) => {
    const renderer = createRenderer(settings)
    const world = burningAt(100)
    announce(renderer, world, WIELDER, 'muLongHac', -5000)

    expect(flamesAt(world, renderer, 0)).toEqual([])
    expect(renderer.perf.effectLoad.flames).toBe(0)
  })
})

describe('a falling hero', () => {
  test('sheds the clips that follow him but keeps those on the ground', () => {
    const renderer = createRenderer()
    const world = standing()
    for (const effectId of ['ungCuoiGio', 'ngocBoiSongNgu', 'hanBangLy'] as const) {
      announce(renderer, world, bareBuild(), effectId, 1000)
    }
    const upright = spritesOf(world, renderer, 1010)
    expect(ofSheet(upright, 'thunder/feather')).not.toEqual([])
    expect(ofSheet(upright, 'thunder/twinFish')).not.toEqual([])

    world.hero.hp = 0
    spritesOf(world, renderer, 1020)
    const falling = spritesOf(world, renderer, 1120)

    expect(ofSheet(falling, 'thunder/feather')).toEqual([])
    expect(ofSheet(falling, 'thunder/twinFish')).toEqual([])
    expect(ofSheet(falling, 'thunder/frost')).not.toEqual([])
  })
})

describe('the worn auras when calm', () => {
  const AURA_KEYS: ReadonlySet<string> = new Set([
    BOOKS.guardBack.key,
    BOOKS.guardFront.key,
    BOOKS.orb.key,
    sheetFile('thunder/banThachLoiGiap'),
  ])

  const worn = (settings: Partial<Settings>, buffs: BuffSkillId[], seconds: number) => {
    const renderer = createRenderer(settings)
    const world = standing()
    const build = bareBuild({ buffSkills: buffs.map((skillId) => ({ skillId, level: 1 })) })
    renderer.showEvent({ type: 'buffEnded', skillId: buffs[0]! }, world, build, 0, 'high')
    world.hero.buffRemainingSeconds.fill(10)
    world.elapsedSeconds = seconds
    return spritesOf(world, renderer, seconds * 1000)
      .filter(({ key }) => AURA_KEYS.has(key))
      .map(({ key, frame, x, y }) => ({ key, frame, x, y }))
  }

  const AURAS: BuffSkillId[][] = [['hoTheLoiCuong'], ['danLoiQuyNguyen'], ['banThachLoiGiap']]

  test.each(AURAS)('moves %s normally', (skillId) => {
    expect(worn({}, [skillId], 1.2)).not.toEqual(worn({}, [skillId], 1.37))
  })

  test.each(AURAS)('holds %s on one frame with reduced motion or low graphics', (skillId) => {
    for (const settings of [{ reducedMotion: true }, { graphicsQuality: 'low' as const }]) {
      const first = worn(settings, [skillId], 1.2)

      expect(first).not.toEqual([])
      expect(worn(settings, [skillId], 1.37)).toEqual(first)
    }
  })
})

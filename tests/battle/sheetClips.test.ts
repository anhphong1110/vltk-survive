import { describe, expect, test } from 'vitest'
import type { SpriteOptions } from '../../src/art/effects/painter.ts'
import { VFX_SHEETS } from '../../src/art/effects/vfxSheets.ts'
import type { Clip } from '../../src/battle/effects/clips.ts'
import { createEffectPlayer, type EffectPlayer } from '../../src/battle/effects/effectPlayer.ts'
import { sheetClip, sheetFrame, type SheetCue } from '../../src/battle/effects/sheetClips.ts'
import { groundMatrix } from '../../src/battle/geometry/groundTransform.ts'
import { LAYER_ORDER, type LayerName } from '../../src/battle/layers.ts'
import { createWorldSnapshot } from '../../src/contracts/snapshot.ts'
import { DEPTH_SCALE } from '../../src/shell/groundProjection.ts'
import { recordLayers } from './recorder.ts'

type Frame = Parameters<EffectPlayer['draw']>[1]
type Sprite = SpriteOptions & { layer: LayerName; key: string; frame: string | number; x: number; y: number }

const sprites = (player: EffectPlayer, overrides: Partial<Frame> = {}): Sprite[] => {
  const { layers, drawn } = recordLayers()
  player.draw(layers, {
    nowMs: 0,
    alpha: 1,
    world: createWorldSnapshot(),
    warnings: [],
    lean: false,
    lowGraphics: false,
    reducedMotion: false,
    reduceFlash: false,
    ...overrides,
  })
  return LAYER_ORDER.flatMap((layer) =>
    drawn(layer).flatMap((item) =>
      item.kind === 'sprite'
        ? [{ ...item.options, layer, key: item.key, frame: item.frame, x: item.x, y: item.y }]
        : [],
    ),
  )
}

const playing = (...clips: Clip[]) => {
  const player = createEffectPlayer()
  player.add(clips.map((clip) => ({ kind: 'clip', clip })), 0)
  return player
}

const drawOnce = (clip: Clip, overrides: Partial<Frame> = {}) => sprites(playing(clip), overrides)[0]!

const nova = (cue: Partial<SheetCue> = {}) =>
  sheetClip({ sheet: 'thunder/nova', at: { x: 40, y: 20 }, radius: 110, ...cue })

const everyTenMs = (player: EffectPlayer, untilMs: number) =>
  Array.from({ length: untilMs / 10 }, (_, index) => sprites(player, { nowMs: index * 10 })[0]!)

describe('sheet clips', () => {
  test('a sheet covers the requested radius and keeps its foot in place', () => {
    const drawn = drawOnce(sheetClip({ sheet: 'thunder/nova', at: { x: 40, y: 20 }, radius: 220, ground: true }))
    expect(drawn).toMatchObject({ x: 40, y: 20, scale: 2, originX: 0.5, originY: 0.5 })
  })

  test.each([undefined, 800])('runs a one-shot sheet through its frames once over %s ms', (lifeMs) => {
    const life = lifeMs ?? (VFX_SHEETS['thunder/nova'].frames * 1000) / VFX_SHEETS['thunder/nova'].fps
    const player = playing(nova({ lifeMs }))

    const drawn = everyTenMs(player, life)

    expect([...new Set(drawn.map(({ frame }) => frame))]).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
    expect(drawn.every(({ alpha }) => alpha === 1)).toBe(true)
    expect(sprites(player, { nowMs: life })).toEqual([])
    expect(player.size).toBe(0)
  })

  test('counts frames by share of life for a one-shot and by its own rate for a loop', () => {
    expect([0, 399, 400, 900].map((ageMs) => sheetFrame('thunder/nova', ageMs, 800))).toEqual([0, 3, 4, 7])
    expect(sheetFrame('thunder/nova', 120)).toBe(3)
    expect([0, 200, 800, 900].map((ageMs) => sheetFrame('thunder/shell', ageMs, 5000))).toEqual([0, 2, 0, 1])
  })

  test.each([[2000, 120], [200, 50]])('loops over %s ms and fades over the last %s ms', (lifeMs, fadeMs) => {
    const shell = () => sheetClip({ sheet: 'thunder/shell', at: { x: 0, y: 0 }, radius: 45, lifeMs })
    const at = (nowMs: number) => drawOnce(shell(), { nowMs })

    expect(at(100)).toMatchObject({ frame: 1, alpha: 1 })
    if (lifeMs > 900) expect(at(900)).toMatchObject({ frame: 1, alpha: 1 })
    expect(at(lifeMs - fadeMs).alpha).toBeCloseTo(1)
    expect(at(lifeMs - fadeMs / 2).alpha).toBeCloseTo(0.5)
  })

  test('cross-fades a soft sheet into its next frame', () => {
    const player = playing(sheetClip({ sheet: 'thunder/shell', at: { x: 0, y: 0 }, radius: 45, lifeMs: 2000 }))

    const drawn = sprites(player, { nowMs: 750 })

    expect(drawn.map(({ frame }) => frame)).toEqual([7, 0])
    expect(drawn[1]!.alpha).toBeCloseTo(0.5)
  })

  test('lies under the figures on the ground and flies above them otherwise', () => {
    const under = { left: 0, right: 80, top: 0, bottom: 40 }

    expect(drawOnce(nova({ ground: true })).layer).toBe('groundEffects')
    expect(drawOnce(nova()).layer).toBe('air')
    expect(drawOnce(nova(), { warnings: [under] }).layer).toBe('airUnderWarnings')
  })

  test.each([
    ['turned by an angle', { angle: Math.PI / 2 }, 150],
    ['laid on the ground', { matrix: groundMatrix(Math.PI / 2, 1, 1) }, 100],
  ] as const)('slides under a warning reached only once %s', (_, turn, top) => {
    const lane = (cue: Partial<SheetCue>) =>
      sheetClip({ sheet: 'thunder/lietDiaChan', at: { x: 0, y: 0 }, radius: 208, ...cue })
    const warnings = [{ left: -5, right: 5, top, bottom: top + 20 }]

    expect(drawOnce(lane({}), { warnings }).layer).toBe('air')
    expect(drawOnce(lane(turn), { warnings }).layer).toBe('airUnderWarnings')
  })

  test('mirrors about its foot', () => {
    const drawn = drawOnce(sheetClip({ sheet: 'thunder/lietDiaChan', at: { x: 0, y: 0 }, radius: 208, mirror: true }))

    expect(drawn.flip).toBe(true)
    expect(drawn.originX).toBeCloseTo(1 - VFX_SHEETS['thunder/lietDiaChan'].footX)
  })

  test('turns only the sheets drawn to be turned', () => {
    expect(drawOnce(nova({ angle: 1 })).angle).toBe(0)
    expect(drawOnce(sheetClip({ sheet: 'thunder/echo', at: { x: 0, y: 0 }, radius: 47, angle: 1 })).angle).toBe(1)
  })

  test('hands the ground matrix, tint and strength to the painter', () => {
    const matrix = groundMatrix(1, 1, 2)

    expect(drawOnce(nova({ matrix, tint: 0x80dcff, alpha: 0.5 }))).toMatchObject({ matrix, tint: 0x80dcff, alpha: 0.5 })
  })

  test('waits out its delay', () => {
    const player = playing(nova({ delayMs: 100 }))

    expect(sprites(player, { nowMs: 90 })).toEqual([])
    expect(sprites(player, { nowMs: 110 })).not.toEqual([])
  })
})

describe('following a body', () => {
  const worldWithFoe = (previousX: number, x: number) => {
    const world = createWorldSnapshot()
    world.enemies.count = 1
    world.enemies.uid[0] = 4
    world.enemies.previousX[0] = previousX
    world.enemies.x[0] = x
    world.enemies.previousZ[0] = 100
    world.enemies.z[0] = 100
    return world
  }
  const onFoe = () => nova({ follow: 4, at: { x: 0, y: -48 }, lifeMs: 800 })

  test('sits on the interpolated body and stays where the foe was last seen', () => {
    const player = playing(onFoe())

    const [alive] = sprites(player, { nowMs: 10, alpha: 0.5, world: worldWithFoe(400, 500) })
    const [dead] = sprites(player, { nowMs: 20 })

    expect(alive!.x).toBeCloseTo(450)
    expect(alive!.y).toBeCloseTo(100 * DEPTH_SCALE - 48)
    expect([dead!.x, dead!.y]).toEqual([alive!.x, alive!.y])
  })

  test('draws nothing for a foe it has never seen', () => {
    expect(sprites(playing(onFoe()), { nowMs: 10 })).toEqual([])
  })

  test('falls back to the given feet for a foe it has never seen', () => {
    const clip = nova({ follow: 4, at: { x: 0, y: -48 }, fallback: { x: 70, y: 90 } })

    const [drawn] = sprites(playing(clip), { nowMs: 10 })

    expect([drawn!.x, drawn!.y]).toEqual([70, 42])
  })

  test('starts a looping sheet partway through its cycle when asked', () => {
    const feather = (phaseMs: number) =>
      sheetClip({ sheet: 'thunder/feather', at: { x: 0, y: 0 }, radius: 42, lifeMs: 2000, phaseMs })

    expect([drawOnce(feather(0)).frame, drawOnce(feather(400)).frame]).toEqual([0, 4])
  })

  test('keeps a hero clip on the hero between two sim steps', () => {
    const world = createWorldSnapshot()
    world.hero.previousX = 100
    world.hero.x = 300

    const drawn = drawOnce(nova({ follow: 'hero', at: { x: 22, y: -96 } }), { nowMs: 10, alpha: 0.5, world })

    expect([drawn.x, drawn.y]).toEqual([222, -96])
  })
})

describe('sheet clips with calmer settings', () => {
  test('holds the middle frame for at most 250 ms with reduced motion', () => {
    const player = playing(
      sheetClip({ sheet: 'thunder/shell', at: { x: 0, y: 0 }, radius: 45, lifeMs: 2000 }),
      nova({ delayMs: 60 }),
    )

    for (const nowMs of [10, 100]) {
      const drawn = sprites(player, { nowMs, reducedMotion: true })
      expect(drawn.map(({ key, frame }) => [key, frame])).toEqual([['thunder/shell.webp', 4]])
    }
    expect(player.size).toBe(1)
    sprites(player, { nowMs: 250, reducedMotion: true })
    expect(player.size).toBe(0)
  })

  test('dims with reduced flashing without changing its timing', () => {
    const [drawn] = sprites(playing(nova({ lifeMs: 800 })), { nowMs: 400, reduceFlash: true })

    expect(drawn!.alpha).toBeCloseTo(0.35)
    expect(drawn!.frame).toBe(4)
  })

  test('never adds a glow copy', () => {
    const drawn = sprites(playing(nova()), { nowMs: 10 })

    expect(drawn.map(({ layer }) => layer)).toEqual(['air'])
  })
})

import { describe, expect, test } from 'vitest'
import { BOOKS } from '../../src/art/effects/flipbook.ts'
import { sized, type Clip } from '../../src/battle/effects/clips.ts'
import { effectsOf } from '../../src/battle/effects/combatEffects.ts'
import { createEffectPlayer, type EffectPlayer } from '../../src/battle/effects/effectPlayer.ts'
import type { BattleEffect, EffectContext } from '../../src/battle/effects/effectTypes.ts'
import { createSkillMemory } from '../../src/battle/effects/skillMemory.ts'
import type { BattleLayers, LayerName } from '../../src/battle/layers.ts'
import { createWorldSnapshot } from '../../src/contracts/snapshot.ts'
import { DEPTH_SCALE } from '../../src/shell/groundProjection.ts'
import { createGearArena, type GearLoadout } from '../unit/legendary.harness.ts'
import { bareBuild } from './bareBuild.ts'
import { recordLayers, type Drawn } from './recorder.ts'

type Frame = Parameters<EffectPlayer['draw']>[1]

const frame = (overrides: Partial<Frame> = {}): Frame => ({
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

const pillar = (): Clip => ({ ...sized(BOOKS.pillar, 148), at: { x: 0, y: 0 }, life: 0.42, glow: 0.35 })

const clip = (value: Partial<Clip>): BattleEffect => ({
  kind: 'clip',
  clip: { ...pillar(), ...value },
})

const GLOWS: readonly LayerName[] = ['groundGlow', 'airGlow', 'airGlowUnderWarnings']
const ALL: readonly LayerName[] = ['groundEffects', 'airUnderWarnings', 'air', ...GLOWS]

const drawOnce = (player: EffectPlayer, value: Partial<Frame>) => {
  const recorded = recordLayers()
  player.draw(recorded.layers as BattleLayers, frame(value))
  return recorded.drawn
}

type Outline = Extract<Drawn, { kind: 'outline' }>
type Sprite = Extract<Drawn, { kind: 'sprite' }>

const extent = (drawn: readonly Drawn[]) => {
  const points = drawn.filter((item): item is Outline => item.kind === 'outline').flatMap((item) => item.points)
  const xs = points.map(({ x }) => x)
  const ys = points.map(({ y }) => y)
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) }
}

describe('effect player', () => {
  test('bright air effects slide under an active warning', () => {
    const { layers, drawn } = recordLayers()
    const player = createEffectPlayer()
    player.add([{ kind: 'clip', clip: pillar() }], 0)
    player.draw(layers, frame({ nowMs: 50, warnings: [{ left: -50, right: 50, top: -30, bottom: 30 }] }))
    expect(drawn('airUnderWarnings')).not.toEqual([])
    expect([...drawn('air'), ...drawn('airGlow')]).toEqual([])
    player.draw(layers, frame({ nowMs: 60, warnings: [] }))
    expect(drawn('air')).not.toEqual([])
  })

  test('slides a slanted bolt under a warning its tilted end crosses', () => {
    const player = createEffectPlayer()
    player.add([clip({ book: BOOKS.bolt, width: 400, height: 40, angle: Math.PI / 2 })], 0)

    const drawn = drawOnce(player, { nowMs: 50, warnings: [{ left: -5, right: 5, top: 150, bottom: 180 }] })

    expect(drawn('airUnderWarnings')).not.toEqual([])
    expect(drawn('air')).toEqual([])
  })

  test('forgets effects once their life ends', () => {
    const player = createEffectPlayer()
    player.add([clip({ life: 0.4, delay: 0.1 })], 1000)

    drawOnce(player, { nowMs: 1499 })
    expect(player.size).toBe(1)
    drawOnce(player, { nowMs: 1500 })
    expect(player.size).toBe(0)
  })

  test('holds at most 140 effects, giving up extras first', () => {
    const player = createEffectPlayer()
    player.add(Array.from({ length: 100 }, () => clip({ book: BOOKS.burst })), 0)
    player.add(Array.from({ length: 100 }, () => clip({ book: BOOKS.scorch, extra: true })), 0)

    expect(player.size).toBe(140)
    const sprites = drawOnce(player, { nowMs: 10 })('air') as Sprite[]
    expect(sprites.filter(({ key }) => key === BOOKS.burst.key).length).toBeGreaterThanOrEqual(100)
  })

  const dangerCue = (look: 'swap' | 'heroHit'): BattleEffect =>
    ({ kind: 'cue', look, area: { x: 0, z: 0, radius: 90 }, element: 'hoa', lifeMs: 1600 })

  test.each(['swap', 'heroHit'] as const)('keeps the %s cue through a flood of clips', (look) => {
    const player = createEffectPlayer()
    player.add([dangerCue(look)], 0)
    player.add(Array.from({ length: 200 }, () => clip({ book: BOOKS.burst })), 0)

    expect(player.size).toBe(140)
    expect(drawOnce(player, { nowMs: 10 })('groundEffects')).not.toEqual([])
  })

  test('holds no more than 140 even when every effect is a danger cue', () => {
    const player = createEffectPlayer()
    player.add(Array.from({ length: 150 }, () => dangerCue('heroHit')), 0)

    expect(player.size).toBe(140)
  })

  test('ends everything within 250 ms and never glows with reduced motion', () => {
    const player = createEffectPlayer()
    player.add([clip({ life: 2, glow: 0.8 }), clip({ life: 2, delay: 0.5 })], 0)
    player.add([{ kind: 'cue', look: 'swap', area: { x: 0, z: 0, radius: 90 }, element: 'thuy', lifeMs: 1600 }], 0)

    const drawn = drawOnce(player, { nowMs: 100, reducedMotion: true })

    expect(GLOWS.flatMap((layer) => drawn(layer))).toEqual([])
    expect(player.size).toBe(2)
    drawOnce(player, { nowMs: 250, reducedMotion: true })
    expect(player.size).toBe(0)
  })

  const airSpritesAt = (value: Partial<Frame>) => {
    const player = createEffectPlayer()
    player.add([clip({ life: 2, glow: 0.8 })], 0)
    return drawOnce(player, { nowMs: 100, ...value })('air') as Sprite[]
  }

  test('does not dim clips with reduced motion alone', () => {
    const [plain] = airSpritesAt({})
    const [calm] = airSpritesAt({ reducedMotion: true })

    expect(calm!.options.alpha).toBe(plain!.options.alpha)
  })

  test('dims clips and drops their glow when reducing flashes, keeping their timing', () => {
    const [plain] = airSpritesAt({})
    const player = createEffectPlayer()
    player.add([clip({ life: 2, glow: 0.8 }), clip({ life: 2, delay: 0.5 })], 0)

    const drawn = drawOnce(player, { nowMs: 100, reduceFlash: true })

    expect((drawn('air') as Sprite[])[0]!.options.alpha).toBeCloseTo(plain!.options.alpha! * 0.35)
    expect(GLOWS.flatMap((layer) => drawn(layer))).toEqual([])
    drawOnce(player, { nowMs: 1999, reduceFlash: true })
    expect(player.size).toBe(2)
    const later = drawOnce(player, { nowMs: 2100, reduceFlash: true })
    expect(later('air')).not.toEqual([])
    expect(player.size).toBe(1)
  })

  test('drops extra clips when frames run lean', () => {
    const player = createEffectPlayer()
    player.add([clip({ extra: true })], 0)

    const drawn = drawOnce(player, { nowMs: 50, lean: true })

    expect(ALL.flatMap((layer) => drawn(layer))).toEqual([])
  })

  test('outlines an area cue exactly on the rule circle', () => {
    const player = createEffectPlayer()
    player.add([{ kind: 'cue', look: 'area', area: { x: 30, z: 100, radius: 90 }, element: 'tho', lifeMs: 300 }], 0)

    const { left, right, top, bottom } = extent(drawOnce(player, { nowMs: 20 })('groundEffects'))

    expect([left, right]).toEqual([expect.closeTo(-60), expect.closeTo(120)])
    expect([top, bottom]).toEqual([expect.closeTo(10 * DEPTH_SCALE), expect.closeTo(190 * DEPTH_SCALE)])
  })

  test('keeps a following cue on its boss between two sim steps', () => {
    const world = createWorldSnapshot()
    world.enemies.count = 1
    world.enemies.uid[0] = 4
    world.enemies.previousX[0] = 400
    world.enemies.x[0] = 500
    world.enemies.previousZ[0] = 100
    world.enemies.z[0] = 200
    const player = createEffectPlayer()
    player.add([{ kind: 'cue', look: 'swap', area: { x: 0, z: 0, radius: 90 }, element: 'kim', lifeMs: 1600, followUid: 4 }], 0)

    const { left, right, top, bottom } = extent(drawOnce(player, { nowMs: 800, alpha: 0.5, world })('groundEffects'))

    expect((left + right) / 2).toBeCloseTo(450)
    expect((top + bottom) / 2).toBeCloseTo(150 * DEPTH_SCALE)
  })

  test('keeps a following clip on the hero between two sim steps', () => {
    const world = createWorldSnapshot()
    world.hero.previousX = 100
    world.hero.x = 300
    world.hero.previousZ = 100
    world.hero.z = 200
    const player = createEffectPlayer()
    player.add([clip({ book: BOOKS.cast, follow: true, at: { x: 0, y: -48 } })], 0)

    const [sprite] = drawOnce(player, { nowMs: 50, alpha: 0.5, world })('air') as Sprite[]

    expect(sprite!.x).toBeCloseTo(200)
    expect(sprite!.y).toBeCloseTo(150 * DEPTH_SCALE - 48)
  })

  test('draws a following clip at its fallback point when the followed body was never seen', () => {
    const player = createEffectPlayer()
    player.add([clip({ book: BOOKS.cast, follow: 999, fallback: { x: 300, y: 200 }, at: { x: 0, y: -48 } })], 0)

    const [sprite] = drawOnce(player, { nowMs: 50 })('air') as Sprite[]

    expect(sprite).toMatchObject({ x: 300, y: 152 })
  })
})

describe('a long fight', () => {
  const HUYEN_LOI: GearLoadout = {
    actives: ['lienLoi', 'loiTrong', 'tranPhu', 'thienTeTanLoi'],
    buffs: ['hoTheLoiCuong', 'danLoiQuyNguyen'],
  }
  const LIET_HOA: GearLoadout = {
    school: 'lietHoa',
    actives: ['hoaTienLienChau', 'viemBocTram', 'xichViemXung', 'phuongHoangNietBan'],
    buffs: ['phanThanQuyet', 'nhienHuyetCong'],
  }
  const TICKS = 1800
  const TICK_MS = 1000 / 60

  test.each([['huyenLoi', HUYEN_LOI], ['lietHoa', LIET_HOA]] as const)('never piles up %s effects', (_, loadout) => {
    const arena = createGearArena({ ...loadout, maxHp: 1e9, critChance: 0.5 })
    const { hero } = arena.sim.snapshot
    for (let index = 0; index < 30; index++) {
      arena.spawn(hero.x + 60 * Math.cos(index) + index * 3, hero.z + 60 * Math.sin(index))
    }
    const context: EffectContext = {
      world: arena.sim.snapshot,
      build: bareBuild({
        activeSkills: loadout.actives!.map((skill) =>
          typeof skill === 'string' ? { skillId: skill, level: 1, variantId: null } : skill,
        ),
        buffSkills: loadout.buffs!.map((skillId) => ({ skillId, level: 1 })),
      }),
      quality: 'high',
      reducedMotion: false,
      memory: createSkillMemory(),
    }
    const player = createEffectPlayer()
    let nowMs = 0
    let added = 0
    let peak = 0

    for (let tick = 0; tick < TICKS; tick++) {
      nowMs = tick * TICK_MS
      for (const { event } of arena.run(1, { buffSlot0: true, buffSlot1: true })) {
        const effects = effectsOf(event, context)
        added += effects.length
        player.add(effects, nowMs)
      }
      drawOnce(player, { nowMs, world: arena.sim.snapshot })
      peak = Math.max(peak, player.size)
    }

    expect(added).toBeGreaterThan(140)
    expect(peak).toBeLessThanOrEqual(140)
    drawOnce(player, { nowMs: nowMs + 3000 })
    expect(player.size).toBe(0)
  }, 30_000)
})

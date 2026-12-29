import { describe, expect, test } from 'vitest'
import { BOOKS } from '../../src/art/effects/flipbook.ts'
import { HIP_ABOVE_FEET } from '../../src/art/figures/hero.ts'
import type { Clip } from '../../src/battle/effects/clips.ts'
import { effectsOf } from '../../src/battle/effects/combatEffects.ts'
import type { BattleEffect, CueLook, EffectContext } from '../../src/battle/effects/effectTypes.ts'
import { createSkillMemory } from '../../src/battle/effects/skillMemory.ts'
import { DAMAGE_SOURCES } from '../../src/contracts/run.ts'
import type { SimEvent } from '../../src/contracts/simEvents.ts'
import type { BuffSkillId, SkillId, SkillPhase } from '../../src/contracts/skills.ts'
import { createWorldSnapshot } from '../../src/contracts/snapshot.ts'
import { ALL_SKILL_SPECS } from '../../src/data/skills/catalog.ts'
import { toStage } from '../../src/shell/groundProjection.ts'
import { bareBuild } from './bareBuild.ts'

const context = (overrides: Partial<EffectContext> = {}): EffectContext => ({
  world: createWorldSnapshot(),
  build: bareBuild(),
  quality: 'medium',
  reducedMotion: false,
  memory: createSkillMemory(),
  ...overrides,
})

const cast = (skillId: SkillId, phase: SkillPhase = 'active'): SimEvent => ({
  type: 'skillPhaseStarted',
  skillId,
  phase,
  x: 0,
  z: 0,
  facingRadians: 0,
  targetX: 200,
  targetZ: 100,
  radiusScale: 1,
  coneHalfAngleRadians: 0,
  range: 0,
})

const buff = (skillId: SkillId): SimEvent => ({ type: 'buffStarted', skillId: skillId as BuffSkillId, radiusScale: 1 })

const damaged = (x: number, z: number, overrides: Partial<Extract<SimEvent, { type: 'enemyDamaged' }>> = {}): SimEvent => ({
  type: 'enemyDamaged',
  enemyUid: 1,
  amount: 10,
  critical: false,
  element: 'tho',
  skillId: null,
  x,
  z,
  ...overrides,
})

const killed: SimEvent = { type: 'enemyKilled', enemyUid: 1, kindId: 'enemy:cuocPhi', elite: false, x: 5, z: 6 }
const heroHit: SimEvent = { type: 'heroDamaged', amount: 1, absorbedByShield: 0, sourceUid: 0, source: DAMAGE_SOURCES[0] }

const cues = (effects: readonly BattleEffect[], look?: CueLook) =>
  effects.flatMap((effect) => (effect.kind === 'cue' && (!look || effect.look === look) ? [effect] : []))

const clips = (effects: readonly BattleEffect[]): Clip[] =>
  effects.flatMap((effect) => (effect.kind === 'clip' ? [effect.clip] : []))

const booksOf = (effects: readonly BattleEffect[]) => clips(effects).map(({ book }) => book)

const SILENT_AT_CAST: readonly SkillId[] = ['lienLoi', 'chuTuocAn']
const WITHOUT_RADIUS: readonly SkillId[] = ['danLoiQuyNguyen', 'nhienHuyetCong']

describe('skill effects', () => {
  test.each(ALL_SKILL_SPECS.filter(({ id }) => ![...SILENT_AT_CAST, ...WITHOUT_RADIUS].includes(id))
    .map((spec) => [spec.id, spec.kind] as const))(
    'shows %s when it goes off',
    (skillId, kind) => {
      expect(effectsOf(kind === 'buff' ? buff(skillId) : cast(skillId), context())).not.toEqual([])
    },
  )

  test('leaves Liên Lôi to the lightning of each hit', () => {
    expect(effectsOf(cast('lienLoi'), context())).toEqual([])
  })

  test('leaves Chu Tước to the burst of its seal, marking nothing at cast', () => {
    expect(effectsOf(cast('chuTuocAn'), context())).toEqual([])
  })

  test('shows Dẫn Lôi Quy Nguyên on the hero only, having no area to mark', () => {
    const effects = effectsOf(buff('danLoiQuyNguyen'), context())

    expect(booksOf(effects)).toEqual([BOOKS.cast])
    expect(cues(effects)).toEqual([])
  })

  test('shows Nhiên Huyết Công on the hero only, having no area to mark', () => {
    expect(cues(effectsOf(buff('nhienHuyetCong'), context()))).toEqual([])
  })

  test('flares through the windup and stays silent in recovery', () => {
    expect(booksOf(effectsOf(cast('loiTrong', 'windup'), context()))).toEqual([BOOKS.cast])
    expect(effectsOf(cast('loiTrong', 'recovery'), context())).toEqual([])
  })

  test('drops a pillar and a burst with one ring where the strike lands', () => {
    const effects = effectsOf(cast('thienTeTanLoi'), context())

    expect(booksOf(effects).map(({ key }) => key)).toEqual([BOOKS.pillar.key, 'thunder/nova.webp', BOOKS.burst.key])
    expect(clips(effects)[0]!.at).toEqual(toStage(200, 100))
  })

  test('never lays a second array over the field the snapshot already draws', () => {
    expect(booksOf(effectsOf(cast('tranPhu'), context()))).toEqual([BOOKS.ward])
    expect(booksOf(effectsOf(cast('thienLoiVong'), context()))).toEqual([])
    expect(cues(effectsOf(cast('thienLoiVong'), context()), 'area')).toHaveLength(1)
  })

  test('raises the cast aura from the hip and keeps it on the hero', () => {
    const effects = effectsOf(buff('danLoiQuyNguyen'), context())

    expect(clips(effects)).toMatchObject([{ at: { x: 0, y: -HIP_ABOVE_FEET }, follow: true, width: 118 }])
  })

  test('keeps one short, plain layer for reduced motion and low quality', () => {
    for (const calm of [{ reducedMotion: true }, { quality: 'low' as const }]) {
      const effects = effectsOf(cast('thienTeTanLoi'), context(calm))

      expect(booksOf(effects)).toEqual([BOOKS.pillar])
      expect(clips(effects)[0]).toMatchObject({ glow: 0 })
      expect(clips(effects)[0]!.life).toBeLessThanOrEqual(0.25)
      expect(cues(effects, 'area')[0]!.lifeMs).toBeLessThanOrEqual(250)
    }
  })
})

describe('combat cues', () => {
  test('marks a critical hit larger and longer than a plain one', () => {
    const [hit] = cues(effectsOf(damaged(0, 0), context()), 'hit')
    const [crit] = cues(effectsOf(damaged(0, 0, { critical: true }), context()), 'crit')

    expect(hit).toMatchObject({ lifeMs: 180, area: { radius: 26 } })
    expect(crit!.area.radius).toBeCloseTo(26 * 1.6)
    expect(crit!.lifeMs).toBe(260)
  })

  test('keeps only critical hits and hero damage on low quality', () => {
    const low = context({ quality: 'low' })

    expect(effectsOf(damaged(0, 0), low)).toEqual([])
    expect(effectsOf(killed, low)).toEqual([])
    expect(cues(effectsOf(damaged(0, 0, { critical: true }), low), 'crit')).toHaveLength(1)
    expect(cues(effectsOf(heroHit, low), 'heroHit')).toHaveLength(1)
  })

  test('grows and lengthens bursts on high quality, capping the kill', () => {
    const high = context({ quality: 'high' })
    const [hit] = cues(effectsOf(damaged(0, 0), high), 'hit')
    const [kill] = cues(effectsOf(killed, high), 'kill')

    expect(hit!.area.radius).toBeCloseTo(26 * 1.25)
    expect(hit!.lifeMs).toBeCloseTo(180 * 1.4)
    expect(kill!.area.radius).toBeCloseTo(44 * 1.25)
    expect(kill!.lifeMs).toBeLessThanOrEqual(380)
  })

  test('marks a dash where it ends', () => {
    expect(cues(effectsOf({ type: 'heroDashed', x: 7, z: 9 }, context()), 'dash')).toMatchObject([
      { area: { x: 7, z: 9, radius: 32 } },
    ])
  })

  test('shatters and pulses around the hero when the shield breaks', () => {
    const effects = effectsOf({ type: 'heroShieldBroken' }, context())

    expect(cues(effects, 'shatter')).toMatchObject([{ lifeMs: 360, area: { radius: 56 } }])
    expect(cues(effects, 'pulse')).toMatchObject([{ lifeMs: 380, area: { radius: 110 } }])
  })

  test('announces only the element swap of Vô Diện Tông Sư, following it', () => {
    const world = createWorldSnapshot()
    world.enemies.count = 1
    world.enemies.uid[0] = 9
    world.enemies.x[0] = 40
    world.enemies.z[0] = 50
    world.enemies.radius[0] = 30
    const swap = (bossId: 'voDienTongSu' | 'traiChuHacLam'): SimEvent => ({
      type: 'bossPhaseChanged', enemyUid: 9, bossId, phaseIndex: 1, element: 'thuy',
    })

    expect(effectsOf(swap('voDienTongSu'), context({ world }))).toMatchObject([
      { look: 'swap', lifeMs: 1600, followUid: 9, element: 'thuy', area: { x: 40, z: 50, radius: 90 } },
    ])
    expect(effectsOf(swap('traiChuHacLam'), context({ world }))).toEqual([])
  })
})

describe('chain lightning', () => {
  const chainHit = (x: number, z: number) => damaged(x, z, { skillId: 'lienLoi' })
  const boltMiddle = (effects: readonly BattleEffect[]) => clips(effects).find(({ book }) => book === BOOKS.bolt)!.at

  const chest = (x: number, z: number) => ({ x, y: toStage(x, z).y - HIP_ABOVE_FEET })
  const between = (a: { x: number; y: number }, b: { x: number; y: number }) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

  test('links targets struck on one tick and restarts from the hero on the next', () => {
    const world = createWorldSnapshot()
    world.tick = 10
    world.hero.x = 0
    world.hero.z = 0
    const shared = context({ world })

    const first = effectsOf(chainHit(100, 0), shared)
    const second = effectsOf(chainHit(200, 100), shared)
    const third = effectsOf(chainHit(300, 0), shared)
    world.tick = 11
    const later = effectsOf(chainHit(400, 0), shared)

    expect(booksOf(first)).toEqual([BOOKS.bolt, BOOKS.burst])
    expect(boltMiddle(first)).toEqual(between(chest(0, 0), chest(100, 0)))
    expect(boltMiddle(second)).toEqual(between(chest(100, 0), chest(200, 100)))
    expect(boltMiddle(third)).toEqual(between(chest(200, 100), chest(300, 0)))
    expect(boltMiddle(later)).toEqual(between(chest(0, 0), chest(400, 0)))
  })

  test('ignores damage that is not the chain’s own lightning', () => {
    expect(clips(effectsOf(damaged(1, 1, { skillId: 'lienLoi', element: 'hoa' }), context()))).toEqual([])
    expect(clips(effectsOf(damaged(1, 1, { skillId: 'loiTrong' }), context()))).toEqual([])
  })
})

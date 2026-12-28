import { describe, expect, test } from 'vitest'
import { BOOKS } from '../../src/art/effects/flipbook.ts'
import { VFX_SHEETS } from '../../src/art/effects/vfxSheets.ts'
import { HIP_ABOVE_FEET } from '../../src/art/figures/hero.ts'
import type { Clip } from '../../src/battle/effects/clips.ts'
import { effectsOf } from '../../src/battle/effects/combatEffects.ts'
import type { EffectContext } from '../../src/battle/effects/effectTypes.ts'
import { drawHeroAuras } from '../../src/battle/effects/heroAuras.ts'
import { createSkillMemory } from '../../src/battle/effects/skillMemory.ts'
import type { SimEvent } from '../../src/contracts/simEvents.ts'
import type { ActiveSkillId, BuffSkillId, SkillVariantId } from '../../src/contracts/skills.ts'
import { createWorldSnapshot } from '../../src/contracts/snapshot.ts'
import { ALL_SKILL_SPECS } from '../../src/data/skills/catalog.ts'
import { toStage } from '../../src/shell/groundProjection.ts'
import { seconds } from '../unit/legendary.harness.ts'
import { activeStage, clipsOf, FOES, sheetKey, silhouette, type Foe, type Frame } from './huyenLoiStage.ts'
import { recordLayers } from './recorder.ts'

const ACTIVES = ALL_SKILL_SPECS.flatMap((spec) =>
  spec.sect === 'huyenLoi' && spec.kind !== 'buff' ? [spec] : [],
)

const WEAK = FOES.map((foe) => ({ ...foe, hp: 1 }))
const STAGES: Partial<Record<ActiveSkillId, readonly Foe[]>> = {
  lienLoi: Array.from({ length: 8 }, (_, index) => ({ dx: 70 + index * 30, dz: (index % 2) * 40 })),
  thienTeTanLoi: WEAK,
  thienLoiVong: [...FOES, { dx: 40, dz: -40, boss: true }],
}

const activeCast = (frame: Frame, skillId: ActiveSkillId) =>
  frame.events.flatMap((event) =>
    event.type === 'skillPhaseStarted' && event.phase === 'active' && event.skillId === skillId ? [event] : [],
  )[0]

const playedBy = (frames: readonly Frame[], key: string) =>
  frames.flatMap(({ clips }) => clips.filter(({ book }) => book.key === key))

const castOnce = (skillId: ActiveSkillId, variantId: SkillVariantId | null, ticks = seconds(1)) => {
  const scene = activeStage(skillId, variantId, STAGES[skillId])
  const frames = scene.runUntil((frame) => activeCast(frame, skillId) !== undefined)
  return { ...scene, frames: [...frames, ...scene.run(ticks)] }
}

describe('every Huyền Lôi path has its own look', () => {
  test('covers the eighteen level four paths', () => {
    expect(ACTIVES.flatMap(({ variants }) => variants)).toHaveLength(18)
  })

  test.each(ACTIVES.map(({ id, variants }) => [id, variants.map((variant) => variant.id)] as const))(
    '%s looks different on each level four path',
    (skillId, variants) => {
      const looks = [null, ...variants].map((path) => {
        const { run } = activeStage(skillId, path, STAGES[skillId])
        return silhouetteOf(run(seconds(6)))
      })
      expect(new Set(looks).size).toBe(3)
    },
  )
})

const silhouetteOf = (frames: readonly Frame[]) => JSON.stringify(silhouette(frames))

describe('paths read from the rule', () => {
  test('lietDiaChan-a points five fissures across the fan, as long as the event range', () => {
    const { frames } = castOnce('lietDiaChan', 'lietDiaChan-a', 0)
    const cast = activeCast(frames.at(-1)!, 'lietDiaChan')!
    const fissures = playedBy(frames, sheetKey('thunder/lietDiaChan'))
    const lane = (2 * cast.coneHalfAngleRadians) / 5

    expect(fissures).toHaveLength(5)
    fissures.map(groundReach).forEach(({ angle, length }, index) => {
      const off = angle - (cast.facingRadians - cast.coneHalfAngleRadians + (index + 0.5) * lane)
      expect(Math.atan2(Math.sin(off), Math.cos(off))).toBeCloseTo(0, 4)
      expect(length).toBeCloseTo(cast.range, 3)
    })
  })

  test('loiTrong-a grows one ring per pulse', () => {
    const { frames } = castOnce('loiTrong', 'loiTrong-a')
    const spec = ACTIVES.find(({ id }) => id === 'loiTrong')!
    const { delivery } = spec.variants.find(({ id }) => id === 'loiTrong-a')!
    if (delivery?.kind !== 'nova') throw new Error('loiTrong-a is a nova')
    const radii = playedBy(frames, sheetKey('thunder/nova')).map(
      ({ width }) => (width / VFX_SHEETS['thunder/nova'].width) * VFX_SHEETS['thunder/nova'].radius,
    )

    expect(radii).toHaveLength(delivery.pulses)
    radii.forEach((radius, pulse) => expect(radius).toBeCloseTo(delivery.radius + delivery.radiusStep * pulse, 3))
  })

  test('thienTeTanLoi-b crosses two mirrored slants where an execute kills', () => {
    const { frames } = castOnce('thienTeTanLoi', 'thienTeTanLoi-b', 0)
    const slants = playedBy(frames, BOOKS.slant.key)

    expect(slants.map(({ flip }) => flip ?? false).sort()).toEqual([false, true])
    expect(slants[0]!.at).toEqual(slants[1]!.at)
  })

  test('nguLoiOanhDinh-b drops one wide pillar per strike and no nova', () => {
    const { frames } = castOnce('nguLoiOanhDinh', 'nguLoiOanhDinh-b')

    expect(playedBy(frames, BOOKS.pillar.key).map(({ width }) => width)).toEqual([92, 92, 92, 92, 92])
    expect(playedBy(frames, BOOKS.slant.key)).toEqual([])
    expect(playedBy(frames, sheetKey('thunder/nova'))).toEqual([])
  })
})

function groundReach({ matrix }: Clip & { matrix?: { spin: number; scaleX: number; scaleY: number; tilt: number } }) {
  const { spin, scaleX, scaleY, tilt } = matrix!
  const reach = VFX_SHEETS['thunder/lietDiaChan'].radius
  const x = Math.cos(tilt) * reach * scaleX
  const y = Math.sin(tilt) * reach * scaleY
  const onScreen = {
    x: x * Math.cos(spin) - y * Math.sin(spin),
    y: x * Math.sin(spin) + y * Math.cos(spin),
  }
  return { angle: Math.atan2(onScreen.y / 0.69, onScreen.x), length: Math.hypot(onScreen.x, onScreen.y / 0.69) }
}

const context = (overrides: Partial<EffectContext> = {}): EffectContext => ({
  world: createWorldSnapshot(),
  build: { activeSkills: [], buffSkills: [] },
  quality: 'medium',
  reducedMotion: false,
  memory: createSkillMemory(),
  ...overrides,
})

const phase = (skillId: ActiveSkillId, name: 'windup' | 'active'): SimEvent => ({
  type: 'skillPhaseStarted',
  skillId,
  phase: name,
  x: 0,
  z: 0,
  facingRadians: 0,
  targetX: 100,
  targetZ: 0,
  radiusScale: 1,
  coneHalfAngleRadians: 0,
  range: 0,
})

describe('cues shared by the skills', () => {
  test('flares at the chest through the windup, and not for a free echo', () => {
    const [flare] = clipsOf(effectsOf(phase('lienLoi', 'windup'), context()))

    expect(flare).toMatchObject({ width: 96, follow: true, life: 0.1, at: { x: 0, y: -HIP_ABOVE_FEET } })
    expect(flare!.book).toBe(BOOKS.cast)
    expect(clipsOf(effectsOf(phase('lienLoi', 'active'), context())).map(({ book }) => book)).not.toContain(BOOKS.cast)
  })

  test('arcs a thienLoiVong bolt from the foe that just died to the one it reaches', () => {
    const shared = context()
    const kill: SimEvent = { type: 'enemyKilled', enemyUid: 3, kindId: 'enemy:cuocPhi', elite: false, x: 40, z: 0 }
    effectsOf(kill, shared)
    const bolt = clipsOf(
      effectsOf({ type: 'skillStrikeLanded', skillId: 'thienLoiVong', x: 140, z: 0, radiusScale: 0.35 }, shared),
    ).find(({ book }) => book === BOOKS.bolt)!

    expect(bolt.at).toEqual({ x: toStage(90, 0).x, y: toStage(90, 0).y - HIP_ABOVE_FEET })
  })

  test('bursts a single ring at the hero when the armour reflects', () => {
    const shared = context()
    const reflect: SimEvent = { type: 'skillStrikeLanded', skillId: 'banThachLoiGiap', x: 0, z: 0, radiusScale: 1 }
    const rings = [...effectsOf(reflect, shared), ...effectsOf(reflect, shared)]
    const [ring, ...rest] = clipsOf(rings)

    expect(rest).toEqual([])
    expect(ring!.book.key).toBe(sheetKey('thunder/nova'))
    expect(ring!.width).toBeCloseTo((VFX_SHEETS['thunder/nova'].width * 95) / VFX_SHEETS['thunder/nova'].radius)
    expect(ring!.life).toBeCloseTo(0.22)
  })
})

describe('buffs worn by the hero', () => {
  const worn = (skillId: BuffSkillId, battleMs: number) => {
    const world = createWorldSnapshot()
    world.hero.x = world.hero.previousX = 200
    world.hero.z = world.hero.previousZ = 100
    world.hero.buffRemainingSeconds[0] = 3
    const record = recordLayers()
    drawHeroAuras(record.layers, world, [{ skillId, level: 1 }], {
      nowMs: battleMs,
      alpha: 1,
      warnings: [],
      lean: true,
      reducedMotion: false,
      reduceFlash: false,
    })
    const sprites = (['groundEffects', 'air'] as const).flatMap((layer) =>
      record.drawn(layer).flatMap((item) => (item.kind === 'sprite' ? [item] : [])),
    )
    return { sprites, feet: toStage(200, 100) }
  }

  test('rings hoTheLoiCuong with a 132 wide guard turning at 15 frames a second', () => {
    const { sprites } = worn('hoTheLoiCuong', 0)

    expect(new Set(sprites.map(({ options }) => options.width))).toEqual(new Set([132]))
    expect(worn('hoTheLoiCuong', 1000 / 15 + 1).sprites[0]!.frame).toBe(Number(sprites[0]!.frame) + 1)
  })

  test('hovers two orbs beside danLoiQuyNguyen', () => {
    const { sprites, feet } = worn('danLoiQuyNguyen', 800)
    const orbs = sprites.filter(({ key, options }) => key === BOOKS.orb.key && options.alpha! > 0.5)

    expect(orbs.map(({ x }) => x - feet.x).sort((a, b) => a - b)).toEqual([-34, 34])
    orbs.forEach(({ y }) => expect(y - feet.y).toBeCloseTo(-55))
    expect(orbs.map(({ options }) => options.width)).toEqual([45, 45])
    expect(Math.abs(Number(orbs[0]!.frame) - Number(orbs[1]!.frame))).toBe(6)
  })

  test('wraps banThachLoiGiap armour around the hero', () => {
    const { sprites, feet } = worn('banThachLoiGiap', 0)

    expect(sprites[0]).toMatchObject({ key: sheetKey('thunder/banThachLoiGiap'), x: feet.x, y: feet.y - 42 })
    expect(sprites[0]!.options.alpha).toBeCloseTo(0.8)
  })
})

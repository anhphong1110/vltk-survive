import { describe, expect, test } from 'vitest'
import { BOOKS } from '../../src/art/effects/flipbook.ts'
import { VFX_SHEETS, type SheetName } from '../../src/art/effects/vfxSheets.ts'
import { HIP_ABOVE_FEET } from '../../src/art/figures/hero.ts'
import type { Clip } from '../../src/battle/effects/clips.ts'
import { effectsOf } from '../../src/battle/effects/combatEffects.ts'
import type { EffectContext } from '../../src/battle/effects/effectTypes.ts'
import { drawHeroAuras } from '../../src/battle/effects/heroAuras.ts'
import { createSkillMemory, firstThisTick } from '../../src/battle/effects/skillMemory.ts'
import { SKILL_VFX_SPECS } from '../../src/battle/effects/skillVfxCatalog.ts'
import type { SimEvent } from '../../src/contracts/simEvents.ts'
import type { ActiveSkillId, BuffSkillId, SkillVariantId } from '../../src/contracts/skills.ts'
import { createWorldSnapshot, type WorldSnapshot } from '../../src/contracts/snapshot.ts'
import { ALL_SKILL_SPECS } from '../../src/data/skills/catalog.ts'
import { toStage } from '../../src/shell/groundProjection.ts'
import { BOSS, seconds } from '../unit/legendary.harness.ts'
import { bareBuild } from './bareBuild.ts'
import { activeStage, clipsOf, foeHip, FOES, learned, sheetKey, silhouette, type Foe, type Frame } from './huyenLoiStage.ts'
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

const castOnce = (
  skillId: ActiveSkillId,
  variantId: SkillVariantId | null,
  ticks = seconds(1),
  foes = STAGES[skillId],
) => {
  const scene = activeStage(skillId, variantId, foes)
  const frames = scene.runUntil((frame) => activeCast(frame, skillId) !== undefined)
  return { ...scene, frames: [...frames, ...scene.run(ticks)] }
}

const radiusOf = (sheet: SheetName, { width }: Clip) => (width / VFX_SHEETS[sheet].width) * VFX_SHEETS[sheet].radius

const hitTicks = (frames: readonly Frame[], skillId: ActiveSkillId) =>
  frames.filter(({ events }) =>
    events.some((event) => event.type === 'enemyDamaged' && event.skillId === skillId),
  ).length

const reverseGusts = (frames: readonly Frame[]) => playedBy(frames, BOOKS.gust.key).filter(({ reverse }) => reverse)

const PAIR: readonly Foe[] = [{ dx: 70, dz: 0 }, { dx: 130, dz: 20 }]

interface PathLook {
  skillId: ActiveSkillId
  ticks?: number
  foes?: readonly Foe[]
  shows(frames: readonly Frame[], scene: ReturnType<typeof castOnce>): void
}

const pulls = (skillId: 'tranPhu' | 'thienLoiVong'): PathLook => ({
  skillId,
  ticks: seconds(4),
  shows: (frames) => {
    expect(hitTicks(frames, skillId)).toBeGreaterThan(1)
    expect(reverseGusts(frames)).toHaveLength(hitTicks(frames, skillId))
  },
})

const DEFINING: Record<string, PathLook> = {
  'lienLoi-a': {
    skillId: 'lienLoi',
    ticks: seconds(0.5),
    shows: (frames) => expect(playedBy(frames, BOOKS.bolt.key)).toHaveLength(8),
  },
  'lienLoi-b': {
    skillId: 'lienLoi',
    ticks: seconds(0.5),
    foes: PAIR,
    shows: (frames) => {
      const hits = playedBy(frames, BOOKS.bolt.key).length
      const returns = playedBy(frames, BOOKS.slant.key)

      expect(hits).toBeGreaterThan(PAIR.length)
      expect(returns.map(({ width }) => width)).toEqual(Array(hits - PAIR.length).fill(52))
    },
  },
  'loiTrong-a': {
    skillId: 'loiTrong',
    shows: (frames) => expect(playedBy(frames, sheetKey('thunder/nova'))).toHaveLength(3),
  },
  'loiTrong-b': {
    skillId: 'loiTrong',
    shows: (frames) => expect(playedBy(frames, BOOKS.clap.key).map(({ width }) => width)).toEqual([142]),
  },
  'tranPhu-a': pulls('tranPhu'),
  'tranPhu-b': {
    skillId: 'tranPhu',
    ticks: seconds(4),
    shows: (frames) => {
      expect(playedBy(frames, BOOKS.burst.key).map(({ width }) => width).filter((width) => width > 100))
        .toEqual([58 * 2.4])
      expect(reverseGusts(frames)).toEqual([])
    },
  },
  'thienTeTanLoi-a': {
    skillId: 'thienTeTanLoi',
    foes: [{ dx: 70, dz: 0 }, { dx: -150, dz: 0 }, { dx: 0, dz: 200 }],
    shows: (frames) => {
      const pillars = playedBy(frames, BOOKS.pillar.key)

      expect(pillars).toHaveLength(3)
      expect(new Set(pillars.map(({ at }) => `${at.x}:${at.y}`)).size).toBe(3)
    },
  },
  'thienTeTanLoi-b': {
    skillId: 'thienTeTanLoi',
    ticks: 0,
    shows: (frames) => {
      const slants = playedBy(frames, BOOKS.slant.key)

      expect(slants.map(({ flip }) => flip ?? false).sort()).toEqual([false, true])
      expect(slants[0]!.at).toEqual(slants[1]!.at)
    },
  },
  'lietDiaChan-a': {
    skillId: 'lietDiaChan',
    shows: (frames) => expect(playedBy(frames, sheetKey('thunder/lietDiaChan'))).toHaveLength(5),
  },
  'lietDiaChan-b': {
    skillId: 'lietDiaChan',
    shows: (frames) => {
      const beats = frames.filter((frame) => playedBy([frame], sheetKey('thunder/lietDiaChan')).length > 0)

      expect(playedBy(frames, sheetKey('thunder/lietDiaChan'))).toHaveLength(3)
      expect(beats).toHaveLength(3)
    },
  },
  'loiTruongTran-a': {
    skillId: 'loiTruongTran',
    shows: (frames) =>
      expect(playedBy(frames, sheetKey('thunder/loiTruongTran')).map(({ life }) => life)).toEqual([0.16, 0.16, 0.16]),
  },
  'loiTruongTran-b': {
    skillId: 'loiTruongTran',
    shows: (frames) => {
      const [staff] = playedBy(frames, sheetKey('thunder/loiTruongTran'))
      const [ring] = playedBy(frames, sheetKey('thunder/nova'))

      expect(ring!.at).toEqual(staff!.at)
      expect(radiusOf('thunder/nova', ring!)).toBeCloseTo(radiusOf('thunder/loiTruongTran', staff!))
    },
  },
  'thienLoiVong-a': pulls('thienLoiVong'),
  'thienLoiVong-b': {
    skillId: 'thienLoiVong',
    ticks: seconds(4),
    shows: (frames, { arena, enemies }) => {
      const boss = enemies.at(-1)!.slot
      const chest = toStage(arena.rt.enemies.buffer.x[boss]!, arena.rt.enemies.buffer.z[boss]!)
      const marked = (frame: Frame) => playedBy([frame], BOOKS.burst.key).filter(({ width }) => width === 47)
      const struck = frames.filter(({ events }) =>
        events.some((event) => event.type === 'enemyDamaged' && event.enemyUid === enemies.at(-1)!.uid),
      )

      expect(struck.length).toBeGreaterThan(1)
      expect(frames.filter((frame) => marked(frame).length > 0)).toEqual(struck)
      frames.flatMap(marked).forEach(({ at }) => expect(at).toEqual({ x: chest.x, y: chest.y - foeHip(BOSS) }))
    },
  },
  'nguLoiOanhDinh-a': {
    skillId: 'nguLoiOanhDinh',
    shows: (frames) => {
      expect(playedBy(frames, BOOKS.slant.key)).toHaveLength(7)
      expect(playedBy(frames, sheetKey('thunder/nova')).map((ring) => Math.round(radiusOf('thunder/nova', ring))))
        .toEqual([150])
    },
  },
  'nguLoiOanhDinh-b': {
    skillId: 'nguLoiOanhDinh',
    shows: (frames) => {
      expect(playedBy(frames, BOOKS.pillar.key).map(({ width }) => width)).toEqual([92, 92, 92, 92, 92])
      expect(playedBy(frames, BOOKS.slant.key)).toEqual([])
      expect(playedBy(frames, sheetKey('thunder/nova'))).toEqual([])
    },
  },
  'loiKiemTran-a': {
    skillId: 'loiKiemTran',
    ticks: seconds(1),
    shows: (frames) => {
      const swords = frames.at(-1)!.sprites.filter(({ key }) => key === sheetKey('thunder/loiKiemTran'))

      expect(swords).toHaveLength(5)
    },
  },
  'loiKiemTran-b': {
    skillId: 'loiKiemTran',
    ticks: seconds(4.2),
    shows: (frames) => {
      const dives = playedBy(frames, sheetKey('thunder/loiKiemTran')).filter(({ travel }) => travel)

      expect(dives).toHaveLength(3)
    },
  },
}

describe('every Huyền Lôi path has its own look', () => {
  test('names a defining visual for every level four path', () => {
    const paths = ACTIVES.flatMap(({ variants }) => variants.map(({ id }) => id))

    expect(Object.keys(DEFINING).sort()).toEqual([...paths].sort())
  })

  test.each(Object.entries(DEFINING))('%s draws its defining visual', (path, { skillId, ticks, foes, shows }) => {
    const scene = castOnce(skillId, path as SkillVariantId, ticks, foes)

    shows(scene.frames, scene)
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

  const drumRadii = (frames: readonly Frame[]) =>
    playedBy(frames, sheetKey('thunder/nova')).map((ring) => Math.round(radiusOf('thunder/nova', ring)))

  test.each([
    ['only the last pulse reaches', 172, 1, [95, 165]],
    ['the first pulse misses', 125, 1, [95, 130, 165]],
    ['a hasted cast reaches late', 172, 2.5, [95, 165]],
  ])('loiTrong-a rings the pulse that happened when %s a foe', (_case, distance, attackSpeed, radii) => {
    const scene = activeStage('loiTrong', 'loiTrong-a', [{ dx: 60, dz: 0 }, { dx: distance, dz: 0 }])
    Object.assign(scene.arena.rt.stats, { attackSpeedMultiplier: attackSpeed })
    scene.runUntil(({ events }) => events.some(({ type }) => type === 'skillPhaseStarted'))
    scene.arena.rt.enemies.hp[scene.enemies[0]!.slot] = 0
    const frames = scene.runUntil((frame) => activeCast(frame, 'loiTrong') !== undefined)

    expect(drumRadii([...frames, ...scene.run(30)])).toEqual(radii)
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
  build: bareBuild(),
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
      calm: false,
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

describe('cues that must not repeat or run ahead', () => {
  const damaged = (skillId: ActiveSkillId, enemyUid: number, x: number): SimEvent => ({
    type: 'enemyDamaged', skillId, enemyUid, x, z: 0, amount: 1, critical: false,
    element: SKILL_VFX_SPECS[skillId].element,
  })

  const netOf = (variantId: SkillVariantId) => {
    const shared = context({ build: bareBuild({ activeSkills: [learned('thienLoiVong', variantId)] }) })
    const sighting = {
      uid: 1, born: 0, skillId: 'thienLoiVong', variant: variantId, x: 0, z: 0, radius: 120, remainingRatio: 1,
    } as const
    shared.memory.fields.set(1, sighting)
    return shared
  }

  test('bursts once on an elite the storm net hits twice in one tick', () => {
    const shared = netOf('thienLoiVong-b')
    shared.memory.elites.add(7)

    const clips = [damaged('thienLoiVong', 7, 40), damaged('thienLoiVong', 7, 40)]
      .flatMap((event) => clipsOf(effectsOf(event, shared)))

    expect(clips.filter(({ width }) => width === 47)).toHaveLength(1)
  })

  test('does not mistake a death bolt for a beat of the pulling net', () => {
    const shared = netOf('thienLoiVong-a')
    shared.memory.bolts = { tick: shared.world.tick, points: [{ x: 40, z: 0 }] }

    const gusts = (enemyUid: number, x: number) =>
      clipsOf(effectsOf(damaged('thienLoiVong', enemyUid, x), shared)).filter(({ book }) => book === BOOKS.gust)

    expect(gusts(7, 40)).toEqual([])
    expect(gusts(8, 60)).toHaveLength(1)
  })

  test('holds the return slant until its bolt arrives', () => {
    const shared = context()
    const hits = [damaged('lienLoi', 1, 100), damaged('lienLoi', 2, 160), damaged('lienLoi', 1, 100)]

    const clips = hits.flatMap((event) => clipsOf(effectsOf(event, shared)))

    expect(clips.find(({ book }) => book === BOOKS.slant)!.delay).toBeCloseTo(0.06)
  })

  test('leaves the running cast alone when a free echo of it goes off', () => {
    const shared = context()
    effectsOf(phase('loiTrong', 'active'), shared)
    shared.memory.casts.get('loiTrong')!.beat = 2
    ;(shared.world as WorldSnapshot).tick = 10

    effectsOf({ type: 'legendaryTriggered', effectId: 'ngocBoiSongNgu', x: 0, z: 0 }, shared)
    const echoed = effectsOf({ ...phase('loiTrong', 'active'), radiusScale: 1.5 } as SimEvent, shared)

    expect(echoed).not.toEqual([])
    expect(shared.memory.casts.get('loiTrong')).toMatchObject({ beat: 2, tick: 0, radiusScale: 1 })
  })

  test('forgets the beats of earlier ticks', () => {
    const shared = createSkillMemory()

    for (let tick = 0; tick < 100; tick++) firstThisTick(shared, `gust:${tick}`, tick)

    expect(shared.beatTicks.size).toBe(1)
  })
})

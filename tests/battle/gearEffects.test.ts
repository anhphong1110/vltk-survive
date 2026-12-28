import { describe, expect, test } from 'vitest'
import { BOOKS } from '../../src/art/effects/flipbook.ts'
import { VFX_SHEETS, type SheetName } from '../../src/art/effects/vfxSheets.ts'
import { HIP_ABOVE_FEET } from '../../src/art/figures/hero.ts'
import type { Clip } from '../../src/battle/effects/clips.ts'
import { effectsOf } from '../../src/battle/effects/combatEffects.ts'
import type { EffectContext } from '../../src/battle/effects/effectTypes.ts'
import { createEffectPlayer, type EffectPlayer } from '../../src/battle/effects/effectPlayer.ts'
import { bleedClips, gearClips } from '../../src/battle/effects/gearEffects.ts'
import { drawFrostTrail } from '../../src/battle/effects/heroAuras.ts'
import { isSheetClip } from '../../src/battle/effects/sheetClips.ts'
import { createSkillMemory } from '../../src/battle/effects/skillMemory.ts'
import { skillRadiusSu } from '../../src/battle/effects/skillVfxCatalog.ts'
import { LEGENDARY_EFFECTS, type LegendaryEffectId } from '../../src/contracts/gear.ts'
import type { ElementId } from '../../src/contracts/elements.ts'
import type { SimEvent } from '../../src/contracts/simEvents.ts'
import { createWorldSnapshot, ENTITY_FLAGS, type WorldSnapshot } from '../../src/contracts/snapshot.ts'
import { GEAR_SET_SPECS } from '../../src/data/gear/sets.ts'
import { toStage } from '../../src/shell/groundProjection.ts'
import { createGearArena, seconds, VOLLEY } from '../unit/legendary.harness.ts'
import { clipsOf } from './huyenLoiStage.ts'
import { recordLayers } from './recorder.ts'

type GearEvent = Parameters<typeof gearClips>[0]

const EVENT_AT = { x: 300, z: 140 }

const legendary = (effectId: LegendaryEffectId, at = EVENT_AT): GearEvent =>
  ({ type: 'legendaryTriggered', effectId, ...at })
const setProc = (setId: 'thienLoi' | 'huyenVu', trigger: 'hit' | 'buffCast' | 'shieldBreak'): GearEvent =>
  ({ type: 'setTriggered', setId, trigger, ...EVENT_AT })

const feet = toStage(EVENT_AT.x, EVENT_AT.z)
const chest = { x: feet.x, y: feet.y - HIP_ABOVE_FEET }
const onHip = { x: 0, y: -HIP_ABOVE_FEET }

function contextOf(overrides: Partial<EffectContext> = {}, weaponElement: ElementId | null = 'kim'): EffectContext {
  const world = createWorldSnapshot()
  world.hero.x = world.hero.previousX = 200
  world.hero.z = world.hero.previousZ = 100
  const memory = createSkillMemory()
  memory.lastImpactRadius = 80
  return {
    world,
    build: {
      activeSkills: [],
      buffSkills: [],
      gear: { legendaryEffectIds: [...LEGENDARY_EFFECTS], weaponElement },
    },
    quality: 'medium',
    reducedMotion: false,
    memory,
    ...overrides,
  }
}

const sheetClipOf = (sheet: SheetName, radius: number) => ({
  sheet,
  width: expect.closeTo((VFX_SHEETS[sheet].width * radius) / VFX_SHEETS[sheet].radius),
})

const ringRadius = (setId: 'thienLoi' | 'huyenVu', index: number) => {
  const effect = GEAR_SET_SPECS.find(({ id }) => id === setId)!.bonuses[4][index]!
  if (effect.kind !== 'triggered' || !('radius' in effect.action)) throw new Error('not a ring bonus')
  return effect.action.radius
}

const PROCS: [string, GearEvent, object[]][] = [
  ['canLongVan', legendary('canLongVan'), [
    { ...sheetClipOf('thunder/echo', 33), at: chest, angle: (-35 * Math.PI) / 180, delay: 0, life: 0.16 },
    { ...sheetClipOf('thunder/echo', 33), at: chest, angle: (35 * Math.PI) / 180, delay: 0.06, life: 0.16 },
  ]],
  ['giapVayDong', legendary('giapVayDong'), [
    { ...sheetClipOf('thunder/nova', 110), at: feet, layer: 'ground', life: 0.32 },
    { ...sheetClipOf('thunder/shell', 42), at: onHip, follow: true, life: 0.32 },
  ]],
  ['huyetTamY', legendary('huyetTamY'), [
    { ...sheetClipOf('thunder/shell', 39), at: onHip, follow: true, tint: 0xff803b, alpha: 0.8 },
  ]],
  ['muLongHac', legendary('muLongHac'), [
    { ...sheetClipOf('thunder/feather', 19), at: { x: 22, y: -96 }, follow: true, life: 0.6 },
  ]],
  ['voAnhQuan', legendary('voAnhQuan'), [
    { ...sheetClipOf('thunder/nova', 80), at: feet, layer: 'ground', delay: 0.08, life: 0.24, alpha: 0.72 },
  ]],
  ['ungCuoiGio', legendary('ungCuoiGio'), [
    { book: BOOKS.gust, width: 130, height: 90, at: feet, layer: 'ground', life: 0.3 },
    { ...sheetClipOf('thunder/feather', 16), at: { x: -23, y: -13 }, follow: true, flip: true, life: 2.5 },
    { ...sheetClipOf('thunder/feather', 16), at: { x: 23, y: -13 }, follow: true, flip: false, life: 2.5 },
  ]],
  ['hanBangLy', legendary('hanBangLy'), [{ ...sheetClipOf('thunder/frost', 60), at: feet, layer: 'ground', life: 0.26 }]],
  ['ngocBoiSongNgu', legendary('ngocBoiSongNgu'), [
    { ...sheetClipOf('thunder/twinFish', 34), at: onHip, follow: true, life: 0.4 },
  ]],
  ['amDuongBoi', legendary('amDuongBoi'), [
    { ...sheetClipOf('thunder/twinFish', 25), at: chest, life: 0.3 },
    { ...sheetClipOf('thunder/echo', 27), at: chest, angle: 0, life: 0.16 },
  ]],
  ['thienLoi hit', setProc('thienLoi', 'hit'), [
    { book: BOOKS.pillar, width: 72, at: feet, life: 0.24 },
    { ...sheetClipOf('thunder/nova', ringRadius('thienLoi', 0)), at: feet, layer: 'ground', life: 0.24 },
  ]],
  ['huyenVu buffCast', setProc('huyenVu', 'buffCast'), [
    { ...sheetClipOf('thunder/shell', 48), at: onHip, follow: true, tint: 0x80dcff, life: 0.6 },
  ]],
  ['huyenVu shieldBreak', setProc('huyenVu', 'shieldBreak'), [
    { ...sheetClipOf('thunder/nova', ringRadius('huyenVu', 1)), at: feet, layer: 'ground', tint: 0x80dcff, life: 0.4 },
  ]],
]

const shapeOf = (clips: readonly Clip[]) =>
  clips
    .map(({ book, width, life, delay = 0, follow }) =>
      `${book.key} w${Math.round(width)} l${life} d${delay} f${follow ?? false}`)
    .sort()
    .join()

describe('the look of each gear proc', () => {
  test.each(PROCS)('draws %s where it happened', (_name, event, expected) => {
    const clips = gearClips(event, contextOf())

    expect(clips).toHaveLength(expected.length)
    clips.forEach((clip, index) => expect(clip).toMatchObject(expected[index]!))
  })

  test('gives no two procs the same silhouette', () => {
    const shapes = PROCS.map(([, event]) => shapeOf(gearClips(event, contextOf())))

    expect(new Set(shapes).size).toBe(PROCS.length)
  })

  test.each([{ quality: 'low' as const }, { reducedMotion: true }])('keeps one short undelayed layer with %o', (calm) => {
    for (const [name, event] of PROCS) {
      const clips = gearClips(event, contextOf(calm))

      expect(clips, name).toHaveLength(1)
      expect(clips[0]!.life, name).toBeLessThanOrEqual(0.25)
      expect(clips[0]!.delay ?? 0, name).toBe(0)
      expect(clips[0]!.glow, name).toBe(0)
    }
  })

  test('reaches the player through the combat effects', () => {
    for (const [name, event] of PROCS) {
      expect(clipsOf(effectsOf(event as SimEvent, contextOf())), name).not.toEqual([])
    }
  })

  test('stays under the effect cap when every proc fires 200 times in a second', () => {
    const player = createEffectPlayer()
    const context = contextOf()
    for (let trigger = 0; trigger < 200; trigger++) {
      const nowMs = trigger * 5
      player.add(effectsOf(PROCS[trigger % PROCS.length]![1] as SimEvent, context), nowMs)
      drawAt(player, context, nowMs)
    }

    expect(player.size).toBeLessThanOrEqual(140)
  })
})

describe('the blood of Đoạn Hồn Đao', () => {
  const fight = (calm = false) => {
    const arena = createGearArena({ legendaries: ['doanHonDao'], actives: [VOLLEY], critChance: 1 })
    const world = arena.sim.snapshot
    const { uid } = arena.spawn(world.hero.x + 80, world.hero.z)
    const context: EffectContext = {
      world,
      build: {
        activeSkills: [{ skillId: VOLLEY, level: 1, variantId: null }],
        buffSkills: [],
        gear: { legendaryEffectIds: ['doanHonDao'], weaponElement: null },
      },
      quality: 'medium',
      reducedMotion: false,
      memory: createSkillMemory(),
    }
    const blood: { tick: number; clip: Clip }[] = []
    for (let tick = 0; tick < seconds(4); tick++) {
      const fromEvents = arena.run(1).flatMap(({ event }) => clipsOf(effectsOf(event, context)))
      for (const clip of [...fromEvents, ...bleedClips(world, context.memory.bleeding, calm)]) {
        if (isSheetClip(clip) && clip.sheet === 'fire/bleed') blood.push({ tick, clip })
      }
    }
    return { uid, blood }
  }

  test('draws nothing for the trigger itself, which the core places on the hero', () => {
    expect(gearClips(legendary('doanHonDao'), contextOf())).toEqual([])
  })

  test('bleeds on the struck foe and never on the hero', () => {
    const { uid, blood } = fight()

    expect(blood.length).toBeGreaterThan(1)
    expect(blood.map(({ clip }) => clip.follow)).toEqual(blood.map(() => uid))
  })

  test('splashes R27 when the wound opens, then R14 on every bleed tick', () => {
    const { blood } = fight()
    const [first, ...replays] = blood

    expect(first!.clip).toMatchObject({ ...sheetClipOf('fire/bleed', 27), at: onHip, life: 0.2 })
    expect(first!.clip.extra).toBeFalsy()
    expect(replays.length).toBeGreaterThan(3)
    for (const { clip } of replays) {
      expect(clip).toMatchObject({ ...sheetClipOf('fire/bleed', 14), alpha: 0.68, extra: true })
    }
    expect(replays.map(({ tick }, index) => tick - blood[index]!.tick)).toEqual(replays.map(() => seconds(0.5)))
  })

  test('keeps only the first splash when calm', () => {
    const { blood } = fight(true)

    expect(blood).toHaveLength(1)
    expect(blood[0]!.clip).toMatchObject({ ...sheetClipOf('fire/bleed', 27), glow: 0 })
    expect(blood[0]!.clip.life).toBeLessThanOrEqual(0.25)
  })

  test('knows a foe by uid, not by slot, and forgets it when the wound closes or it leaves', () => {
    const world = createWorldSnapshot()
    const { bleeding } = createSkillMemory()
    const splashed = (...foes: [uid: number, bleeds: boolean][]) => {
      world.enemies.count = foes.length
      foes.forEach(([uid, bleeds], slot) => {
        world.enemies.uid[slot] = uid
        world.enemies.flags[slot] = bleeds ? ENTITY_FLAGS.bleeding : 0
      })
      return bleedClips(world, bleeding, false).map(({ follow }) => follow)
    }

    expect(splashed([7, true], [8, false])).toEqual([7])
    expect(splashed([8, false], [7, true])).toEqual([])
    expect(splashed([8, true], [7, true])).toEqual([8])
    expect(splashed([7, false])).toEqual([])
    expect(splashed([7, true])).toEqual([7])
    expect(splashed()).toEqual([])
    expect(splashed([7, true])).toEqual([7])
  })
})

describe('the weapon branch of Âm Dương Bội', () => {
  const branch = (element: ElementId | null, boss = false) => {
    const context = contextOf({}, element)
    const { enemies } = context.world
    enemies.count = 1
    enemies.x[0] = EVENT_AT.x
    enemies.z[0] = EVENT_AT.z
    enemies.flags[0] = boss ? ENTITY_FLAGS.boss : 0
    return gearClips(legendary('amDuongBoi'), context).slice(1)
  }

  test('adds only the fish for a bare hand', () => {
    expect(branch(null)).toEqual([])
  })

  test('heals the hero with a second pair of fish for a wooden weapon', () => {
    expect(branch('moc')).toMatchObject([{ ...sheetClipOf('thunder/twinFish', 22), follow: true, life: 0.24 }])
  })

  test.each([[false, 1.5], [true, 0.45]])('frosts the ground under the victim (boss %s) for %s s', (boss, life) => {
    const [frost] = branch('thuy', boss)

    expect(frost).toMatchObject({ ...sheetClipOf('thunder/frost', 27), at: feet, layer: 'ground' })
    expect(frost!.life).toBeCloseTo(life)
  })

  test('sets the victim alight for a fire weapon', () => {
    expect(branch('hoa')).toMatchObject([{ ...sheetClipOf('fire/burning', 15), at: feet, life: 2, alpha: 0.85 }])
  })

  test.each([[false, 0.3], [true, 0.09]])('cracks earth on the victim chest (boss %s) for %s s', (boss, life) => {
    const [stone] = branch('tho', boss)

    expect(stone).toMatchObject({ book: BOOKS.burst, width: 54, at: chest })
    expect(stone!.life).toBeCloseTo(life)
  })
})

function drawAt(player: EffectPlayer, context: EffectContext, nowMs: number) {
  const record = recordLayers()
  player.draw(record.layers, {
    nowMs,
    alpha: 1,
    world: context.world,
    warnings: [],
    lean: false,
    reducedMotion: false,
    reduceFlash: false,
  })
  return record.drawn('air')
}

describe('the blood shield shell', () => {
  const shielded = () => {
    const context = contextOf()
    const world = context.world as WorldSnapshot
    world.hero.shield = 40
    const player = createEffectPlayer()
    const trigger = (nowMs: number) => player.add(effectsOf(legendary('huyetTamY'), context), nowMs)
    trigger(0)
    return { context, world, player, trigger }
  }

  test('stays on the hero while the shield holds and leaves with it', () => {
    const { context, world, player } = shielded()

    expect(drawAt(player, context, 3000)).not.toEqual([])
    world.hero.shield = 0
    expect(drawAt(player, context, 3010)).toEqual([])
    expect(player.size).toBe(0)
  })

  test('never stacks when the shield is announced again', () => {
    const { player, trigger } = shielded()
    trigger(4000)

    expect(player.size).toBe(1)
  })

  test('is drawn for as long as the core holds the shield, announced only once', () => {
    const arena = createGearArena({ legendaries: ['huyetTamY'], actives: [VOLLEY], lifeSteal: 20 })
    const world = arena.sim.snapshot
    const foe = arena.spawn(world.hero.x + 80, world.hero.z)
    const context = { ...contextOf(), world }
    const player = createEffectPlayer()
    const frames: { up: boolean; drawn: boolean }[] = []
    let announced = 0
    for (let tick = 0; tick < seconds(30); tick++) {
      if (tick === seconds(20)) arena.rt.enemies.buffer.x[foe.slot] = 2000
      const nowMs = (tick * 1000) / 60
      for (const { event } of arena.run(1)) {
        if (event.type !== 'legendaryTriggered') continue
        announced++
        player.add(effectsOf(event, context), nowMs)
      }
      frames.push({ up: world.hero.shield > 0, drawn: drawAt(player, context, nowMs).length > 0 })
    }

    expect(announced).toBe(1)
    expect(frames.filter(({ up }) => up).length).toBeGreaterThan(seconds(18))
    expect(frames.at(-1)!.up).toBe(false)
    expect(frames.map(({ drawn }) => drawn)).toEqual(frames.map(({ up }) => up))
  })

  test('is not pushed out by a crowd of other effects', () => {
    const { context, player } = shielded()
    for (let count = 0; count < 200; count++) player.add(effectsOf(legendary('muLongHac'), context), 10)

    expect(player.size).toBeLessThanOrEqual(140)
    expect(drawAt(player, context, 1000)).not.toEqual([])
  })
})

describe('the frost trail of Hàn Băng Lý', () => {
  const frame = { nowMs: 0, alpha: 1, warnings: [], lean: false, reducedMotion: false, reduceFlash: false }

  const walker = (effects: LegendaryEffectId[] = ['hanBangLy']) => {
    const context = contextOf()
    const { memory } = context
    const world = context.world as WorldSnapshot
    const build = { ...context.build, gear: { legendaryEffectIds: effects, weaponElement: null } }
    const draw = (x: number, seconds: number) => {
      world.hero.previousX = world.hero.x
      world.hero.x = x
      world.elapsedSeconds = seconds
      const record = recordLayers()
      drawFrostTrail(record.layers, world, build, memory.trail, frame)
      const sprites = record.drawn('groundEffects').flatMap((item) => (item.kind === 'sprite' ? [item] : []))
      return [...new Map(sprites.map((sprite) => [sprite.x, sprite])).values()]
    }
    return { draw }
  }

  test('drops a patch every 22 su the hero walks and lets each fade after two seconds', () => {
    const { draw } = walker()
    draw(200, 0)

    expect(draw(210, 0.1)).toHaveLength(1)
    expect(draw(233, 0.2)).toHaveLength(2)
    expect(draw(233, 2.15)).toHaveLength(1)
    expect(draw(233, 2.3)).toEqual([])
  })

  test('covers radius 45 on the ground and never exceeds 64 patches', () => {
    const { draw } = walker()
    let patches = draw(200, 0)
    for (let step = 1; step <= 90; step++) patches = draw(200 + step * 23, step * 0.01)

    expect(patches).toHaveLength(64)
    expect(patches[0]!.options.scale! * VFX_SHEETS['thunder/frost'].radius).toBeCloseTo(45)
  })

  test('leaves nothing without the boots', () => {
    const { draw } = walker([])
    draw(200, 0)

    expect(draw(260, 0.1)).toEqual([])
  })
})

describe('the blast of Vô Ảnh Quan', () => {
  test('takes the radius of the impact that set it off', () => {
    const arena = createGearArena({ legendaries: ['voAnhQuan'], actives: ['thienTeTanLoi'] })
    const { hero } = arena.sim.snapshot
    arena.spawn(hero.x + 80, hero.z)
    const context: EffectContext = {
      world: arena.sim.snapshot,
      build: { activeSkills: [{ skillId: 'thienTeTanLoi', level: 1, variantId: null }], buffSkills: [] },
      quality: 'medium',
      reducedMotion: false,
      memory: createSkillMemory(),
    }
    const nova = sheetClipOf('thunder/nova', skillRadiusSu('thienTeTanLoi', null)!)

    const blasts = arena.run(seconds(8)).flatMap(({ event }) => {
      const clips = clipsOf(effectsOf(event, context))
      return event.type === 'legendaryTriggered' ? [clips] : []
    })

    expect(blasts.length).toBeGreaterThan(0)
    expect(blasts[0]).toMatchObject([nova])
  })

  test('draws nothing before any impact is known', () => {
    const context = contextOf()
    context.memory.lastImpactRadius = 0

    expect(gearClips(legendary('voAnhQuan'), context)).toEqual([])
  })
})

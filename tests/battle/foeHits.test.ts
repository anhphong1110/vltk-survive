import { describe, expect, test } from 'vitest'
import { BOOKS } from '../../src/art/effects/flipbook.ts'
import { HERO_HEIGHT_SU, HIP_ABOVE_FEET } from '../../src/art/figures/hero.ts'
import { foeArt } from '../../src/art/manifest.ts'
import { createDamageNumbers } from '../../src/battle/draw/damageNumbers.ts'
import { createFoeSightings } from '../../src/battle/draw/foeSightings.ts'
import { effectsOf } from '../../src/battle/effects/combatEffects.ts'
import { bleedClips, gearClips } from '../../src/battle/effects/gearEffects.ts'
import { SKILL_VFX_SPECS } from '../../src/battle/effects/skillVfxCatalog.ts'
import type { SimEvent } from '../../src/contracts/simEvents.ts'
import { createWorldSnapshot, ENTITY_FLAGS, type WorldSnapshot } from '../../src/contracts/snapshot.ts'
import { toStage } from '../../src/shell/groundProjection.ts'
import { contextOf, HERO_AT, legendary } from './gearStage.ts'
import { clipsOf } from './huyenLoiStage.ts'

const BOSS_AT = { x: 300, z: 140 }
const BOSS_HEIGHT = foeArt('voDienTongSu', 'kim').heightSu
const BOSS_HIP = (BOSS_HEIGHT * HIP_ABOVE_FEET) / HERO_HEIGHT_SU
const HEAD_GAP = 14

const bossFeet = toStage(BOSS_AT.x, BOSS_AT.z)
const bossHip = { x: bossFeet.x, y: bossFeet.y - BOSS_HIP }

function placeBoss(world: WorldSnapshot, uid = 7, flags: number = ENTITY_FLAGS.boss) {
  world.hostileKinds = ['voDienTongSu']
  const { enemies } = world
  enemies.count = 1
  enemies.uid[0] = uid
  enemies.x[0] = BOSS_AT.x
  enemies.z[0] = BOSS_AT.z
  enemies.radius[0] = 60
  enemies.flags[0] = flags
}

const withBoss = (flags?: number) => {
  const context = contextOf()
  placeBoss(context.world as WorldSnapshot, 7, flags)
  context.memory.foes.note(context.world)
  return context
}

const hit = (skillId: 'lienLoi' | 'loiKiemTran'): SimEvent => ({
  type: 'enemyDamaged',
  enemyUid: 7,
  amount: 10,
  critical: false,
  element: SKILL_VFX_SPECS[skillId].element,
  skillId,
  ...BOSS_AT,
})

describe('hits on a foe', () => {
  test('bleed at the hip of its own height', () => {
    const context = withBoss(ENTITY_FLAGS.boss | ENTITY_FLAGS.bleeding)

    const [splash] = bleedClips(context.world, context.memory.bleeding, false)

    expect(splash!.at).toEqual({ x: 0, y: -BOSS_HIP })
  })

  test('cut across its chest, also on the blow that kills it', () => {
    const context = withBoss()
    const slash = () => gearClips(legendary('canLongVan', BOSS_AT), context)[0]!.at

    expect(slash()).toEqual(bossHip)
    ;(context.world as WorldSnapshot).enemies.count = 0
    expect(slash()).toEqual(bossHip)
  })

  test('end a chain bolt at its hip and start it at the hero hip', () => {
    const context = withBoss()
    const heroFeet = toStage(HERO_AT.x, HERO_AT.z)

    const clips = clipsOf(effectsOf(hit('lienLoi'), context))

    expect(clips.find(({ book }) => book === BOOKS.bolt)!.at).toEqual({
      x: (heroFeet.x + bossHip.x) / 2,
      y: (heroFeet.y - HIP_ABOVE_FEET + bossHip.y) / 2,
    })
    expect(clips.find(({ book }) => book === BOOKS.burst)!.at).toEqual(bossHip)
  })

  test('burst at its hip under an orbiting blade', () => {
    const context = withBoss()

    const [burst] = clipsOf(effectsOf(hit('loiKiemTran'), context))

    expect(burst!.at).toEqual(bossHip)
  })
})

describe('the last number of a killed foe', () => {
  const emptyWorld = createWorldSnapshot()

  test('rises from the head it had', () => {
    const world = createWorldSnapshot()
    placeBoss(world)
    const sightings = createFoeSightings()
    sightings.note(world)
    const numbers = createDamageNumbers(sightings)

    numbers.add(hit('lienLoi'), emptyWorld, 0)

    expect(numbers.at(0)[0]!.y).toBe(bossFeet.y - BOSS_HEIGHT - HEAD_GAP)
  })

  test('forgets foes no longer on the field at the next sighting', () => {
    const world = createWorldSnapshot()
    const sightings = createFoeSightings()
    placeBoss(world, 7)
    sightings.note(world)
    placeBoss(world, 8)
    sightings.note(world)

    expect(sightings.heightOf(emptyWorld, 7)).toBeUndefined()
    expect(sightings.heightOf(emptyWorld, 8)).toBe(BOSS_HEIGHT)
  })
})

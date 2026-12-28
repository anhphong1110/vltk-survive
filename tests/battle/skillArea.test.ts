import { describe, expect, test, vi } from 'vitest'
import { BOOKS } from '../../src/art/effects/flipbook.ts'
import { groundClip } from '../../src/battle/effects/clips.ts'
import { effectsOf } from '../../src/battle/effects/combatEffects.ts'
import type { BattleEffect, EffectContext } from '../../src/battle/effects/effectTypes.ts'
import { createSkillMemory } from '../../src/battle/effects/skillMemory.ts'
import type { LearnedActiveSkill, ActiveSkillId, SkillVariantId } from '../../src/contracts/skills.ts'
import { SKILL_VARIANT_LEVEL } from '../../src/contracts/skills.ts'
import type { SimEvent } from '../../src/contracts/simEvents.ts'
import { DEPTH_SCALE } from '../../src/shell/groundProjection.ts'
import { createGearArena, seconds, type GearLoadout } from '../unit/legendary.harness.ts'
import { bareBuild } from './bareBuild.ts'

const TARGET_OFFSET_SU = 80

const learned = (skillId: ActiveSkillId, variantId: SkillVariantId | null): LearnedActiveSkill =>
  variantId === null ? { skillId, level: 1, variantId } : { skillId, level: SKILL_VARIANT_LEVEL, variantId }

function arenaFor(skill: LearnedActiveSkill, loadout: GearLoadout) {
  const arena = createGearArena({ ...loadout, actives: [skill] })
  const { x, z } = arena.sim.snapshot.hero
  arena.spawn(x + TARGET_OFFSET_SU, z + TARGET_OFFSET_SU / 2)
  return arena
}

function recordImpacts(arena: ReturnType<typeof arenaFor>) {
  const impacts: { x: number; z: number; radius: number }[] = []
  vi.spyOn(arena.rt, 'noteImpact').mockImplementation((x, z, source) => {
    impacts.push({ x, z, radius: source.aoeRadius! })
  })
  return impacts
}

const activeCasts = (events: readonly { readonly event: SimEvent }[]) =>
  events.flatMap(({ event }) => (event.type === 'skillPhaseStarted' && event.phase === 'active' ? [event] : []))

function areaCues(arena: ReturnType<typeof arenaFor>, skill: LearnedActiveSkill, events: readonly SimEvent[]) {
  const context: EffectContext = {
    world: arena.sim.snapshot,
    build: bareBuild({ activeSkills: [skill] }),
    quality: 'medium',
    reducedMotion: false,
    memory: createSkillMemory(),
  }
  return events
    .flatMap((event): BattleEffect[] => effectsOf(event, context))
    .flatMap((effect) => (effect.kind === 'cue' && effect.look === 'area' ? [effect.area] : []))
}

const expectWithin5Percent = (actual: number, expected: number) =>
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(Math.abs(expected) * 0.05 + 1e-4)

const STRIKES = [
  ['thienTeTanLoi', null, undefined],
  ['thienTeTanLoi', 'thienTeTanLoi-a', undefined],
  ['viemBocTram', null, 'lietHoa'],
  ['viemBocTram', 'viemBocTram-a', 'lietHoa'],
  ['phuongHoangNietBan', null, 'lietHoa'],
  ['phuongHoangNietBan', 'phuongHoangNietBan-a', 'lietHoa'],
] as const

describe('the area cue matches the rule', () => {
  test.each(STRIKES)('marks %s %s where and as large as the sim hits', (skillId, variantId, school) => {
    for (const radiusPct of [0, 0.35]) {
      const skill = learned(skillId, variantId)
      const arena = arenaFor(skill, { school, resolved: { radiusPct } })
      const impacts = recordImpacts(arena)

      const [cast] = activeCasts(arena.run(seconds(1)))
      const [area] = areaCues(arena, skill, [cast!])
      const { x, z, radius } = impacts[0]!

      expectWithin5Percent(area!.x, x)
      expectWithin5Percent(area!.z, z)
      expectWithin5Percent(area!.radius, radius)
    }
  })

  test('marks every landing of a repeating strike', () => {
    const skill = learned('thienTeTanLoi', 'thienTeTanLoi-a')
    const arena = arenaFor(skill, {})
    const { x, z } = arena.sim.snapshot.hero
    arena.spawn(x - TARGET_OFFSET_SU, z)
    arena.spawn(x, z - TARGET_OFFSET_SU)
    const impacts = recordImpacts(arena)

    const events = arena.run(seconds(1.2)).map(({ event }) => event)
    const cues = areaCues(arena, skill, events)

    expect(impacts).toHaveLength(3)
    expect(cues).toHaveLength(3)
    cues.forEach((cue, index) => {
      expectWithin5Percent(cue.x, impacts[index]!.x)
      expectWithin5Percent(cue.z, impacts[index]!.z)
      expectWithin5Percent(cue.radius, impacts[index]!.radius)
    })
  })

  test('opens the cone cue on the event’s facing, angle and reach', () => {
    const skill = learned('lietDiaChan', null)
    const arena = arenaFor(skill, { resolved: { radiusPct: 0.35 } })

    const [cast] = activeCasts(arena.run(seconds(1)))
    const [area] = areaCues(arena, skill, [cast!])

    expect(cast!.coneHalfAngleRadians).toBeGreaterThan(0)
    expect(area).toEqual({
      x: cast!.x,
      z: cast!.z,
      facing: cast!.facingRadians,
      halfAngle: cast!.coneHalfAngleRadians,
      radius: cast!.range,
    })
  })

  test('stretches painted ground art over the rule circle after depth compression', () => {
    const { book, width, height } = groundClip('gust', { x: 0, z: 0, radius: 110 })

    expect(book).toBe(BOOKS.gust)
    expect((width * 368) / book.width).toBeCloseTo(220)
    expect((height * 268) / book.height).toBeCloseTo(220 * DEPTH_SCALE)
  })
})

import { describe, expect, test } from 'vitest'
import { createHeroBuildCache, heroBuildOf } from '../../src/shell/heroBuild.ts'
import { campRun, campState } from './camp.fixtures.ts'

describe('the hero build handed to the renderer', () => {
  test('names what the hero wears next to the learned skills', () => {
    const run = campRun(campState())

    const build = heroBuildOf(run)

    expect(build.activeSkills).toBe(run.hero.activeSkills)
    expect(build.gear).toEqual({ legendaryEffectIds: [], weaponElement: 'kim' })
    expect(build.manualIds).toBe(run.journey.manualIds)
  })

  test('is rebuilt only when something it reads is replaced', () => {
    const buildOf = createHeroBuildCache()
    const { hero, inventory, journey } = campRun(campState())
    const run = { hero, inventory, journey }
    const first = buildOf(run)

    run.hero = { ...hero, hp: hero.hp - 1 }
    run.journey = { ...journey }
    expect(buildOf(run)).toBe(first)

    const changes = [
      () => (run.hero = { ...run.hero, activeSkills: [...run.hero.activeSkills] }),
      () => (run.hero = { ...run.hero, buffSkills: [...run.hero.buffSkills] }),
      () => (run.journey = { ...run.journey, manualIds: ['manual:chanCoPho'] }),
      () => (run.inventory = { ...run.inventory, equipped: { ...run.inventory.equipped, weapon: null } }),
    ]
    for (const change of changes) {
      const before = buildOf(run)
      change()
      const after = buildOf(run)

      expect(after).not.toBe(before)
      expect(after).toEqual(heroBuildOf(run))
      expect(buildOf(run)).toBe(after)
    }
  })
})

import { describe, expect, test } from 'vitest'
import { heroBuildOf } from '../../src/shell/heroBuild.ts'
import { campRun, campState } from './camp.fixtures.ts'

describe('the hero build handed to the renderer', () => {
  test('names what the hero wears next to the learned skills', () => {
    const run = campRun(campState())

    const build = heroBuildOf(run)

    expect(build.activeSkills).toBe(run.hero.activeSkills)
    expect(build.gear).toEqual({ legendaryEffectIds: [], weaponElement: 'kim' })
    expect(build.manualIds).toBe(run.journey.manualIds)
  })
})

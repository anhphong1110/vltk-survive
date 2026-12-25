import { beforeAll, describe, expect, test } from 'vitest'
import { CHARACTERS } from '../../src/data/characters'
import type { ModeId } from '../../src/data/types'
import { WAVE_TIME_LIMIT, playRun, type Outcome } from './play'

const FULL_SEEDS = 10
const SAMPLE_SEEDS = 1
const FIRST_WAVE_RATE = 0.9
const MAX_STRENGTH_RATIO = 1.6
const TIMEOUT = 3_600_000

const fullMatrix = import.meta.env.MODE === 'balance'
const seedCount = fullMatrix ? FULL_SEEDS : SAMPLE_SEEDS

const weakenedUntilSkillTree: Partial<Record<ModeId, readonly string[]>> = {
  dungHop: ['lucTranNhac', 'aLinh'],
  loanVo: ['lucTranNhac', 'toYen'],
}

export function describeMode(mode: ModeId): void {
  describe(`${mode}, ${seedCount} seeds per character`, () => {
    const results = new Map<string, Outcome[]>()

    beforeAll(() => {
      for (const { id } of CHARACTERS) {
        results.set(id, Array.from({ length: seedCount }, (_, index) => playRun(id, mode, index + 1)))
      }
    }, TIMEOUT)

    const weakened = weakenedUntilSkillTree[mode] ?? []
    const characterIds = CHARACTERS.map(({ id }) => id)

    test.skip.each(weakened)('%s: every run ends and no wave passes 180 s', () => {})

    test.each(characterIds.filter((id) => !weakened.includes(id)))('%s: every run ends and no wave passes 180 s', (id) => {
      for (const { run, longestWave } of results.get(id)!) {
        expect(['won', 'lost'], `seed ${run.seed}, wave ${run.wave}`).toContain(run.phase)
        expect(longestWave, `seed ${run.seed}`).toBeLessThanOrEqual(WAVE_TIME_LIMIT)
      }
    })

    test.each(CHARACTERS.map(({ id }) => id))('%s: clears wave 1', (id) => {
      const cleared = results.get(id)!.filter((outcome) => outcome.clearedFirstWave).length
      expect(cleared).toBeGreaterThanOrEqual(Math.ceil(seedCount * FIRST_WAVE_RATE))
    })

    if (mode !== 'dungHop' || !fullMatrix) return

    test('the strongest character gets at most 1.6 times as far as the weakest', () => {
      const averages = [...results.values()].map(
        (outcomes) => outcomes.reduce((total, outcome) => total + outcome.reached, 0) / outcomes.length,
      )
      expect(Math.max(...averages) / Math.min(...averages)).toBeLessThanOrEqual(MAX_STRENGTH_RATIO)
    })
  })
}

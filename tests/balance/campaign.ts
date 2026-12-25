import { beforeAll, describe, expect, test } from 'vitest'
import { GEAR_SETS } from '../../src/data/gearSets'
import { ELEMENTS } from '../../src/data/types'
import { FINAL_WAVE, waveDef } from '../../src/data/waves'
import type { Lane } from './bot'
import { playRun, type Outcome, type SetId } from './play'

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8]
const BOSS_WAVES = Array.from({ length: FINAL_WAVE }, (_, index) => index + 1).filter((wave) => waveDef(wave).boss)
const PIECE_MARKS = [2, 3, 5]

export function describeCampaign(lane: Lane): void {
  describe.each([undefined, ...GEAR_SETS.map((set) => set.id)])(
    `trọn ${FINAL_WAVE} màn, lối ${lane}, săn bộ %s`,
    (hunt) => {
      let outcomes: Outcome[]

      beforeAll(() => {
        outcomes = SEEDS.map((seed) => playRun('truongCo', 'chinhTong', seed, lane, FINAL_WAVE, hunt))
        console.log(JSON.stringify(summarize(lane, hunt, outcomes)))
      }, 600_000)

      test('thắng được từ tay trắng', () => {
        expect(outcomes.some((outcome) => outcome.passed)).toBe(true)
      })

      test('mọi ván thắng đều chịu đủ năm hành của trùm cuối', () => {
        const winners = outcomes.filter((outcome) => outcome.passed)
        expect(winners.map(({ finalBossElements }) => finalBossElements.length)).toEqual(winners.map(() => ELEMENTS.length))
      })

      test.runIf(hunt)('gom đủ 5 món trước màn cuối trong một ván thắng', () => {
        const complete = outcomes.filter(({ passed, fullSetWave }) => passed && fullSetWave[hunt!]! < FINAL_WAVE)
        expect(complete.length).toBeGreaterThan(0)
      })
    },
  )
}

function summarize(lane: Lane, hunt: SetId | undefined, outcomes: Outcome[]) {
  const winners = outcomes.filter((outcome) => outcome.passed)
  return {
    lane,
    hunt: hunt ?? 'none',
    wins: `${winners.length}/${outcomes.length}`,
    lossWaves: outcomes.filter((outcome) => !outcome.passed).map((outcome) => outcome.reached),
    bossSecondsMinMedianMax: Object.fromEntries(
      BOSS_WAVES.map((wave) => [wave, spread(outcomes.flatMap((outcome) => outcome.bossSeconds[wave] ?? []))]),
    ),
    winnerFinalBossElements: spread(winners.map((outcome) => outcome.finalBossElements.length)),
    ultimateWaves: spread(outcomes.flatMap((outcome) => outcome.ultimateWave ?? [])),
    runsWearing2Or3Or5: Object.fromEntries(
      GEAR_SETS.map(({ id }) => [id, PIECE_MARKS.map((mark) => outcomes.filter((o) => o.setPeak[id] >= mark).length)]),
    ),
    fullSetWaves: hunt ? spread(outcomes.flatMap((outcome) => outcome.fullSetWave[hunt] ?? [])) : [],
    winnerGoldLeft: spread(winners.map((outcome) => outcome.run.gold)),
  }
}

function spread(values: number[]): number[] {
  if (values.length === 0) return []
  const sorted = [...values].sort((a, b) => a - b)
  return [sorted[0], sorted[Math.floor(sorted.length / 2)], sorted[sorted.length - 1]].map(Math.round)
}

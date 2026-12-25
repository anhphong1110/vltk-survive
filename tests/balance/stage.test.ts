import { beforeAll, describe, expect, test } from 'vitest'
import { playRun, type Outcome } from './play'

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8]
const LANES = ['a', 'b'] as const
const BOSS_WAVE = 5

describe.each(LANES)('nhịp màn 1-5, Trương Cổ lối %s', (lane) => {
  let outcomes: Outcome[]

  beforeAll(() => {
    outcomes = SEEDS.map((seed) => playRun('truongCo', 'chinhTong', seed, lane, BOSS_WAVE))
  }, 300_000)

  const winners = () => outcomes.filter((outcome) => outcome.passed)

  test('mỗi lối qua màn 5 ít nhất 4 trên 8 ván, không mang bảo vật', () => {
    expect(winners().length).toBeGreaterThanOrEqual(4)
  })

  test('mọi ván qua được màn 1', () => {
    for (const outcome of outcomes) expect(outcome.reached).toBeGreaterThan(1)
  })

  test('sau màn 1 nâng được ít nhất một cấp', () => {
    for (const outcome of outcomes) expect(outcome.levelsAfterFirstWave).toBeGreaterThanOrEqual(1)
  })

  test('trước boss đã có Tụ Lôi và chiêu nhánh trong ít nhất nửa số ván tới được màn 5', () => {
    const reached = outcomes.filter((outcome) => outcome.reached === BOSS_WAVE)
    const ready = reached.filter((outcome) => outcome.readyForBoss)
    expect(reached.length).toBeGreaterThan(0)
    expect(ready.length * 2).toBeGreaterThanOrEqual(reached.length)
  })

  test('trận boss kéo dài 30 đến 120 giây ở các ván thắng', () => {
    for (const { bossSeconds } of winners()) {
      expect(bossSeconds[BOSS_WAVE]).toBeGreaterThanOrEqual(30)
      expect(bossSeconds[BOSS_WAVE]).toBeLessThanOrEqual(120)
    }
  })
})

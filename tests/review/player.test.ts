import { describe, expect, it } from 'vitest'
import { frame } from '../../review/truc-lam/motion'
import { cast, createState, HOME, keyTravel, poseOf, simulate, type State } from '../../review/truc-lam/player'
import { behindHero } from '../../review/truc-lam/scene'
import { SPELL_LENGTH } from '../../review/truc-lam/spells'

const TICK = 1 / 60

function run(state: State, seconds: number, each: () => void = () => {}) {
  for (let i = 0; i < Math.round(seconds / TICK); i++) {
    simulate(state, TICK)
    each()
  }
}

function loopedCasts(state: State, seconds: number): number[] {
  let last = state.castAt
  const casts: number[] = []
  run(state, seconds, () => {
    if (state.castAt !== last) casts.push((last = state.castAt))
  })
  return casts
}

describe('điều khiển bản thử', () => {
  it('chiêu lặp luôn ra đúng khung đâm trượng, kể cả sau lần đánh tay', () => {
    const state = createState()
    const casts = loopedCasts(state, 9)
    run(state, 0.7)
    cast(state)
    const manual = state.castAt
    const after = loopedCasts(state, 6)
    expect([...casts, ...after].map(at => frame('runCast', at))).toEqual(Array(casts.length + after.length).fill(3))
    expect(casts.length).toBeGreaterThan(3)
    expect(after[0]! - manual).toBeGreaterThanOrEqual(SPELL_LENGTH)
  })

  it('mặc định không kéo về giữa khi chưa chạm mép sân', () => {
    const state = createState()
    let previous = state.hero.x
    run(state, 4, () => {
      expect(state.hero.x).toBeLessThan(previous)
      previous = state.hero.x
    })
    run(state, 2)
    expect(state.hero.x).toBeGreaterThan(previous)
  })

  it('lướt đúng tốc độ và độ dài của game', () => {
    const state = createState()
    Object.assign(state, { motion: 'dash', travel: 0 })
    run(state, 0.1)
    expect(state.hero.x - HOME.x).toBeCloseTo(52)
    run(state, 0.5)
    expect(state.hero.x - HOME.x).toBeCloseTo(104)
    expect(state.step).toBeNull()
  })

  it('giữa hai cú lướt là tư thế đứng, đứng tại chỗ vẫn xem được khung lướt', () => {
    const state = createState()
    Object.assign(state, { motion: 'dash', travel: 0 })
    run(state, 0.3)
    expect(poseOf(state).motion).toBe('idle')
    run(state, 0.55)
    expect(poseOf(state).motion).toBe('dash')
    state.travel = null
    run(state, 0.3)
    expect(poseOf(state).motion).toBe('dash')
  })

  it('bật lại lặp chiêu giữa chu kỳ thì chờ lần đâm trượng kế tiếp', () => {
    const state = createState()
    state.loop = false
    run(state, 5)
    state.loop = true
    const casts = loopedCasts(state, 4)
    expect(casts.length).toBeGreaterThan(1)
    expect(casts.every(at => at > 5)).toBe(true)
    expect(casts.map(at => frame('runCast', at))).toEqual(casts.map(() => 3))
  })

  it('con trỏ đứng yên vẫn kéo hướng ngắm khi nhân vật đi qua', () => {
    const state = createState()
    Object.assign(state, { hero: { x: 200, y: 270 }, pointer: { x: 260, y: 180 }, aim: 0, travel: 0 })
    run(state, TICK)
    expect([state.aim, state.step]).toEqual([0, 0])
    run(state, 1)
    expect([state.aim, state.step]).toEqual([4, 4])
  })

  it('nhả hết phím đi thì dừng', () => {
    expect(keyTravel(['KeyW', 'KeyD'])).toBe(7)
    expect(keyTravel(['KeyA'])).toBe(4)
    expect(keyTravel(['KeyA', 'KeyD'])).toBeNull()
    expect(keyTravel([])).toBeNull()
  })

  it('xếp lớp theo chân Trương Cổ', () => {
    const hero = { x: 100, y: 100 }
    expect([108, 110].map(y => behindHero({ x: 100, y }, hero))).toEqual([true, false])
  })
})

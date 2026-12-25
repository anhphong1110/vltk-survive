import { describe, expect, test, vi } from 'vitest'
import { MAX_VOICES, SOUNDS, createVoiceLimiter, soundFor, type SoundId } from '../../src/audio/sfx'

const fillers: SoundId[] = ['hit', 'crit', 'death', 'strike', 'explosion', 'coin', 'cast', 'attack', 'block', 'heal', 'click']

function fullLimiter() {
  const limiter = createVoiceLimiter()
  const stops = Array.from({ length: MAX_VOICES }, () => vi.fn())
  stops.forEach((stop, index) => limiter.play(fillers[index % fillers.length], index, 100, () => stop))
  return { limiter, stops }
}

const play = (limiter: ReturnType<typeof createVoiceLimiter>, sound: SoundId, now: number, duration = 100) => {
  const start = vi.fn(() => () => {})
  limiter.play(sound, now, duration, start)
  return start.mock.calls.length === 1
}

describe('giới hạn tiếng động', () => {
  test('tiếng giống nhau trong cùng một khoảnh khắc không chồng lên nhau', () => {
    const limiter = createVoiceLimiter()

    expect([play(limiter, 'hit', 1), play(limiter, 'hit', 1), play(limiter, 'death', 1), play(limiter, 'hit', 1.2)]).toEqual([
      true,
      false,
      true,
      true,
    ])
  })

  test(`tối đa 12 tiếng cùng lúc`, () => {
    const { limiter } = fullLimiter()

    expect(MAX_VOICES).toBe(12)
    expect(play(limiter, 'hit', 20)).toBe(false)
  })

  test('tiếng đã dứt nhường chỗ cho tiếng mới', () => {
    const limiter = createVoiceLimiter()
    for (let index = 0; index < MAX_VOICES; index++) play(limiter, fillers[index % fillers.length], index, 1)

    expect(play(limiter, 'hit', 30)).toBe(true)
  })

  test.each<SoundId>(['heroHit', 'shield', 'warning'])('khi đầy, %s vẫn kêu và cắt tiếng thường cũ nhất', (sound) => {
    const { limiter, stops } = fullLimiter()

    expect(play(limiter, sound, 20)).toBe(true)
    expect(stops.map((stop) => stop.mock.calls.length)).toEqual([1, ...Array(MAX_VOICES - 1).fill(0)])
  })
})

test('trận đông quái: người chơi trúng đòn và cảnh báo boss có tiếng riêng', () => {
  expect(soundFor({ type: 'heroHit', x: 0, y: 0, amount: 1 })).toBe('heroHit')
  expect(soundFor({ type: 'warning', x: 0, y: 0 })).toBe('warning')
  expect(soundFor({ type: 'enemyHit', x: 0, y: 0, amount: 1, crit: true, kind: 'thoPhi' })).toBe('crit')
  expect(soundFor({ type: 'enemyHit', x: 0, y: 0, amount: 1, crit: false, kind: 'thoPhi' })).toBe('hit')
})

test('quái sinh con có tiếng riêng, đẻ cả lứa cũng chỉ kêu một lần', () => {
  const limiter = createVoiceLimiter()

  expect(soundFor({ type: 'birth', x: 0, y: 0 })).toBe('birth')
  expect([play(limiter, 'birth', 1), play(limiter, 'birth', 1), play(limiter, 'birth', 1.2), play(limiter, 'birth', 1.3)]).toEqual([
    true,
    false,
    false,
    true,
  ])
})

test('mọi tiếng động từ file đều có file', () => {
  const shipped = Object.keys(import.meta.glob('../../public/assets/sfx/*.mp3'))
  const used = Object.values(SOUNDS).flatMap(({ source }) => (typeof source === 'string' ? [`../../public/assets/sfx/${source}.mp3`] : []))

  expect(shipped.sort()).toEqual(used.sort())
})

import { describe, expect, test } from 'vitest'
import { TRACK_IDS, barSeconds, composeTrack, createSequencer, loopSeconds, scaleOf, trackForWave } from '../../src/audio/music'
import { createRng } from '../../src/rules/rng'

const SEEDS = [1, 2, 3, 40, 999]

describe.each(TRACK_IDS)('bài %s', (id) => {
  test('âm giai của bài là ngũ cung', () => {
    const classes = [...scaleOf(id)].sort((a, b) => a - b)
    const gaps = classes.map((pitch, index) => (classes[(index + 1) % 5] - pitch + 12) % 12)

    expect(classes).toHaveLength(5)
    expect(gaps.every((gap) => gap === 2 || gap === 3)).toBe(true)
  })

  test.each(SEEDS)('mọi nốt có cao độ thuộc âm giai (hạt giống %i)', (seed) => {
    const pitched = composeTrack(id, createRng(seed)).filter((note) => note.voice !== 'drum')

    expect(new Set(pitched.map((note) => note.voice))).toEqual(new Set(['pluck', 'flute']))
    expect(pitched.filter((note) => !scaleOf(id).includes(note.midi % 12))).toEqual([])
  })

  test.each(SEEDS)('vòng lặp khép đúng cuối ô nhịp (hạt giống %i)', (seed) => {
    const notes = composeTrack(id, createRng(seed))
    const length = loopSeconds(id)
    const ends = notes.map((note) => note.time + note.duration)

    expect(length / barSeconds(id)).toBeCloseTo(Math.round(length / barSeconds(id)), 9)
    expect(Math.max(...ends)).toBeCloseTo(length, 9)
    expect(Math.min(...notes.map((note) => note.time))).toBe(0)
    expect(notes.every((note) => note.time < length && note.duration > 0)).toBe(true)
  })
})

test('năm bài khác nhau', () => {
  const tracks = TRACK_IDS.map((id) => JSON.stringify(composeTrack(id, createRng(1))))

  expect(new Set(tracks).size).toBe(5)
})

test('màn thường dùng nhạc của cảnh, màn boss dùng nhạc boss', () => {
  expect([1, 8, 16, 5, 20].map(trackForWave)).toEqual(['trucLam', 'coTran', 'tuyetSon', 'boss', 'boss'])
})

describe('phát theo vòng', () => {
  const note = (time: number) => ({ time, duration: 0.1, midi: 62, voice: 'pluck' as const })
  const notes = [note(0), note(0.5), note(1.5)]
  const run = (times: number[]) => {
    const sequencer = createSequencer(notes, 2)
    return times.map((now) => sequencer.advance(now).map((due) => due.at))
  }

  test('mỗi nốt được xếp đúng một lần, kể cả khi sang vòng mới', () => {
    const times = Array.from({ length: 80 }, (_, index) => index * 0.05)

    expect(run(times).flat()).toEqual([0, 0.5, 1.5, 2, 2.5, 3.5, 4])
  })

  test('sau khi bị ngắt quãng thì bỏ qua các nốt đã lỡ', () => {
    expect(run([0, 100])).toEqual([[0], [100]])
  })
})

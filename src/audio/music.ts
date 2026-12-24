import { waveDef, type SceneId } from '../data/waves'
import type { Rng } from '../rules/rng'

export type TrackId = 'menu' | SceneId | 'boss'

export interface Note {
  time: number
  duration: number
  midi: number
  voice: 'pluck' | 'flute' | 'drum'
}

export interface Due {
  note: Note
  at: number
}

interface Style {
  tonic: number
  intervals: readonly number[]
  bpm: number
  melody: readonly (readonly number[])[]
  pluck: readonly (number | null)[]
  drums: readonly (number | null)[]
}

export const TRACK_IDS: readonly TrackId[] = ['menu', 'trucLam', 'coTran', 'tuyetSon', 'boss']

const GONG = [0, 2, 4, 7, 9]
const SHANG = [0, 2, 5, 7, 10]
const ZHI = [0, 2, 5, 7, 9]
const YU = [0, 3, 5, 7, 10]

const LOW_DRUM = 36
const HIGH_DRUM = 48
const BARS = 8
const BEATS_PER_BAR = 4
const STEPS_PER_BEAT = 2
const STEPS_PER_BAR = BEATS_PER_BAR * STEPS_PER_BEAT
const DEGREES = 5
const HIGHEST_DEGREE = 7
const LEAPS = [-2, -1, -1, 1, 1, 2]

const STYLES: Record<TrackId, Style> = {
  menu: {
    tonic: 62,
    intervals: GONG,
    bpm: 72,
    melody: [[4, 2, 2], [3, 1, 4], [2, 2, 4], [6, 2]],
    pluck: [0, null, 2, null, 3, null, 2, null],
    drums: [null, null, null, null, null, null, null, null],
  },
  trucLam: {
    tonic: 67,
    intervals: ZHI,
    bpm: 100,
    melody: [[2, 1, 1, 2, 2], [3, 1, 2, 2], [1, 1, 2, 4], [2, 2, 2, 2]],
    pluck: [0, 3, 2, 3, 0, 3, 2, 3],
    drums: [LOW_DRUM, null, null, null, HIGH_DRUM, null, null, null],
  },
  coTran: {
    tonic: 57,
    intervals: YU,
    bpm: 92,
    melody: [[3, 3, 2], [2, 1, 1, 4], [4, 1, 1, 2], [3, 3, 1, 1]],
    pluck: [0, null, 0, 2, 1, null, 3, 2],
    drums: [LOW_DRUM, null, null, HIGH_DRUM, LOW_DRUM, null, HIGH_DRUM, null],
  },
  tuyetSon: {
    tonic: 64,
    intervals: SHANG,
    bpm: 80,
    melody: [[6, 2], [4, 4], [2, 2, 4], [8]],
    pluck: [0, 2, 3, 5, null, 3, 2, null],
    drums: [LOW_DRUM, null, null, null, null, null, HIGH_DRUM, null],
  },
  boss: {
    tonic: 60,
    intervals: YU,
    bpm: 140,
    melody: [[1, 1, 2, 1, 1, 2], [2, 1, 1, 2, 2], [1, 1, 1, 1, 4], [3, 3, 2]],
    pluck: [0, 0, 3, 0, 2, 0, 3, 4],
    drums: [LOW_DRUM, LOW_DRUM, HIGH_DRUM, null, LOW_DRUM, LOW_DRUM, HIGH_DRUM, HIGH_DRUM],
  },
}

export function trackForWave(wave: number): TrackId {
  const { boss, scene } = waveDef(wave)
  return boss ? 'boss' : scene
}

export function scaleOf(id: TrackId): number[] {
  const { tonic, intervals } = STYLES[id]
  return intervals.map((interval) => (tonic + interval) % 12)
}

const stepSeconds = (id: TrackId) => 60 / STYLES[id].bpm / STEPS_PER_BEAT

export const barSeconds = (id: TrackId) => stepSeconds(id) * STEPS_PER_BAR

export const loopSeconds = (id: TrackId) => barSeconds(id) * BARS

export function composeTrack(id: TrackId, rng: Rng): Note[] {
  return [...melody(id, rng), ...accompaniment(id, rng), ...percussion(id)].sort((a, b) => a.time - b.time)
}

function pitchAt({ tonic, intervals }: Style, degree: number): number {
  const octave = Math.floor(degree / DEGREES)
  return tonic + octave * 12 + intervals[degree - octave * DEGREES]
}

interface Step {
  length: number
  degree: number
}

function phrase(style: Style, rng: Rng, from: number): Step[] {
  let degree = from
  return rng.pick(style.melody).map((length) => {
    const next = degree + rng.pick(LEAPS)
    degree = next < 0 || next > HIGHEST_DEGREE ? degree * 2 - next : next
    return { length, degree }
  })
}

function cadence(bar: Step[], degree: number): Step[] {
  return [...bar.slice(0, -1), { length: bar[bar.length - 1].length, degree }]
}

function melody(id: TrackId, rng: Rng): Note[] {
  const style = STYLES[id]
  const opening = phrase(style, rng, 2)
  const answer = phrase(style, rng, 3)
  const bridge = phrase(style, rng, 5)
  const turn = phrase(style, rng, 4)
  const bars = [opening, answer, opening, cadence(answer, 3), bridge, turn, opening, cadence(answer, 0)]
  return bars.flatMap((bar, index) => {
    let step = index * STEPS_PER_BAR
    return bar.map(({ length, degree }) => {
      const note: Note = { time: step * stepSeconds(id), duration: length * stepSeconds(id), midi: pitchAt(style, degree), voice: 'flute' }
      step += length
      return note
    })
  })
}

function accompaniment(id: TrackId, rng: Rng): Note[] {
  const style = STYLES[id]
  const roots = [0, rng.pick([3, 4]), 0, rng.pick([1, 3]), rng.pick([2, 4]), rng.pick([1, 2]), rng.pick([3, 4]), 0]
  return roots.flatMap((root, bar) =>
    style.pluck.flatMap((offset, step) => {
      if (offset === null) return []
      const time = (bar * STEPS_PER_BAR + step) * stepSeconds(id)
      return [{ time, duration: stepSeconds(id), midi: pitchAt(style, root + offset) - 12, voice: 'pluck' as const }]
    }),
  )
}

function percussion(id: TrackId): Note[] {
  const { drums } = STYLES[id]
  return Array.from({ length: BARS * STEPS_PER_BAR }, (_, step) => step).flatMap((step) => {
    const midi = drums[step % drums.length]
    if (midi === null) return []
    return [{ time: step * stepSeconds(id), duration: stepSeconds(id), midi, voice: 'drum' as const }]
  })
}

const LOOKAHEAD = 0.2

export function createSequencer(notes: readonly Note[], length: number) {
  let cursor = 0

  return {
    advance(now: number): Due[] {
      const from = Math.max(cursor, now)
      const to = Math.max(from, now + LOOKAHEAD)
      cursor = to
      const due: Due[] = []
      for (let loop = Math.floor(from / length); loop * length < to; loop++) {
        for (const note of notes) {
          const at = loop * length + note.time
          if (at >= from && at < to) due.push({ note, at })
        }
      }
      return due
    },
  }
}

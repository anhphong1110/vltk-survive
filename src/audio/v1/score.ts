export type V1TrackId = 'menu' | 'trucLam' | 'coTran' | 'tuyetSon' | 'boss'

export interface Note {
  time: number
  duration: number
  midi: number
  voice: 'pluck' | 'flute' | 'drum'
}

type Picker = <T>(items: readonly T[]) => T

interface Style {
  tonic: number
  intervals: readonly number[]
  bpm: number
  melody: readonly (readonly number[])[]
  pluck: readonly (number | null)[]
  drums: readonly (number | null)[]
}

export const V1_TRACK_IDS: readonly V1TrackId[] = ['menu', 'trucLam', 'coTran', 'tuyetSon', 'boss']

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

const STYLES: Record<V1TrackId, Style> = {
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

function seededPick(seed: number): Picker {
  let state = seed >>> 0
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0
    let mixed = state
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1)
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61)
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
  return (items) => items[Math.floor(next() * items.length)]!
}

export function scaleOf(id: V1TrackId): number[] {
  const { tonic, intervals } = STYLES[id]
  return intervals.map((interval) => (tonic + interval) % 12)
}

export const stepSeconds = (id: V1TrackId) => 60 / STYLES[id].bpm / STEPS_PER_BEAT

export const barSeconds = (id: V1TrackId) => stepSeconds(id) * STEPS_PER_BAR

export const loopSeconds = (id: V1TrackId) => barSeconds(id) * BARS

export function composeTrack(id: V1TrackId): Note[] {
  const pick = seededPick(V1_TRACK_IDS.indexOf(id) + 1)
  return [...melody(id, pick), ...accompaniment(id, pick), ...percussion(id)].sort((a, b) => a.time - b.time)
}

export function composeClimax(id: V1TrackId, notes: readonly Note[]): Note[] {
  const offBeat = stepSeconds(id) / 2
  return notes.flatMap((note) => {
    if (note.voice === 'pluck') return [{ ...note, midi: note.midi + 12 }]
    if (note.voice === 'drum') return [note, { ...note, time: note.time + offBeat }]
    return []
  })
}

function pitchAt({ tonic, intervals }: Style, degree: number): number {
  const octave = Math.floor(degree / DEGREES)
  return tonic + octave * 12 + intervals[degree - octave * DEGREES]!
}

interface Step {
  length: number
  degree: number
}

function phrase(style: Style, pick: Picker, from: number): Step[] {
  let degree = from
  return pick(style.melody).map((length) => {
    const next = degree + pick(LEAPS)
    degree = next < 0 || next > HIGHEST_DEGREE ? degree * 2 - next : next
    return { length, degree }
  })
}

function cadence(bar: Step[], degree: number): Step[] {
  return [...bar.slice(0, -1), { length: bar[bar.length - 1]!.length, degree }]
}

function melody(id: V1TrackId, pick: Picker): Note[] {
  const style = STYLES[id]
  const opening = phrase(style, pick, 2)
  const answer = phrase(style, pick, 3)
  const bridge = phrase(style, pick, 5)
  const turn = phrase(style, pick, 4)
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

function accompaniment(id: V1TrackId, pick: Picker): Note[] {
  const style = STYLES[id]
  const roots = [0, pick([3, 4]), 0, pick([1, 3]), pick([2, 4]), pick([1, 2]), pick([3, 4]), 0]
  return roots.flatMap((root, bar) =>
    style.pluck.flatMap((offset, step) => {
      if (offset === null) return []
      const time = (bar * STEPS_PER_BAR + step) * stepSeconds(id)
      return [{ time, duration: stepSeconds(id), midi: pitchAt(style, root + offset) - 12, voice: 'pluck' as const }]
    }),
  )
}

function percussion(id: V1TrackId): Note[] {
  const { drums } = STYLES[id]
  return Array.from({ length: BARS * STEPS_PER_BAR }, (_, step) => step).flatMap((step) => {
    const midi = drums[step % drums.length] ?? null
    if (midi === null) return []
    return [{ time: step * stepSeconds(id), duration: stepSeconds(id), midi, voice: 'drum' as const }]
  })
}

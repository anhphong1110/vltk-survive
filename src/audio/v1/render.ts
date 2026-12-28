import { SAMPLE_RATE } from '../synth/tone.ts'
import type { Note } from './score.ts'
import { composeClimax, composeTrack, loopSeconds, type V1TrackId } from './score.ts'

export type CreateOfflineContext = (length: number, sampleRate: number) => OfflineAudioContext

interface Timbre {
  wave: OscillatorType
  level: number
  attack: number
  ring: number
}

const TIMBRES: Record<Note['voice'], Timbre> = {
  pluck: { wave: 'triangle', level: 0.3, attack: 0.005, ring: 0.6 },
  flute: { wave: 'sine', level: 0.25, attack: 0.06, ring: 0 },
  drum: { wave: 'sine', level: 0.6, attack: 0.003, ring: 0.05 },
}

const SILENT = 0.0001
const DRUM_DROP = 0.4
const TAIL_SECONDS = 1
const V1_BUS_LEVEL = 0.6
const V2_LOUDNESS_MATCH = 1.2
export const V1_MUSIC_LEVEL = V1_BUS_LEVEL * V2_LOUDNESS_MATCH

function playNote(context: BaseAudioContext, output: AudioNode, note: Note, at: number): void {
  const { wave, level, attack, ring } = TIMBRES[note.voice]
  const frequency = 440 * 2 ** ((note.midi - 69) / 12)
  const end = at + note.duration + ring
  const oscillator = context.createOscillator()
  const envelope = context.createGain()
  oscillator.type = wave
  oscillator.frequency.setValueAtTime(frequency, at)
  if (note.voice === 'drum') oscillator.frequency.exponentialRampToValueAtTime(frequency * DRUM_DROP, end)
  envelope.gain.setValueAtTime(SILENT, at)
  envelope.gain.linearRampToValueAtTime(level, at + attack)
  if (note.voice === 'flute') envelope.gain.linearRampToValueAtTime(level * 0.7, at + note.duration * 0.8)
  envelope.gain.exponentialRampToValueAtTime(SILENT, end)
  oscillator.connect(envelope)
  envelope.connect(output)
  oscillator.start(at)
  oscillator.stop(end)
}

export function foldTail(rendered: Float32Array, loopLength: number): Float32Array<ArrayBuffer> {
  const loop = new Float32Array(loopLength)
  rendered.forEach((sample, index) => {
    loop[index % loopLength]! += sample
  })
  return loop
}

async function renderNotes(id: V1TrackId, notes: readonly Note[], createContext: CreateOfflineContext) {
  const length = Math.round(loopSeconds(id) * SAMPLE_RATE)
  const context = createContext(length + TAIL_SECONDS * SAMPLE_RATE, SAMPLE_RATE)
  for (const note of notes) playNote(context, context.destination, note, note.time)
  const rendered = await context.startRendering()
  return foldTail(rendered.getChannelData(0), length).map((sample) => sample * V1_MUSIC_LEVEL)
}

export async function renderV1Loop(id: V1TrackId, createContext: CreateOfflineContext) {
  const notes = composeTrack(id)
  const [base, climax] = await Promise.all([
    renderNotes(id, notes, createContext),
    id === 'boss' ? renderNotes(id, composeClimax(id, notes), createContext) : null,
  ])
  return { base, climax }
}

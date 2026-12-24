import type { Note } from './music'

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

export function playNote(context: AudioContext, output: AudioNode, note: Note, at: number): void {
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
  oscillator.connect(envelope).connect(output)
  oscillator.start(at)
  oscillator.stop(end)
}

import { createRng } from '../rules/rng'

const POPS = [
  { at: 0, from: 150, to: 420, seconds: 0.11, loudness: 0.8 },
  { at: 0.09, from: 210, to: 640, seconds: 0.09, loudness: 0.55 },
]
const SECONDS = 0.2
const SPLASH = 0.25
const SEED = 7

export function birthSamples(sampleRate: number): Float32Array<ArrayBuffer> {
  const samples = new Float32Array(Math.ceil(SECONDS * sampleRate))
  const rng = createRng(SEED)
  for (const { at, from, to, seconds, loudness } of POPS) {
    const start = Math.floor(at * sampleRate)
    const length = Math.floor(seconds * sampleRate)
    let phase = 0
    let wet = 0
    for (let index = 0; index < length && start + index < samples.length; index++) {
      const progress = index / length
      phase += (2 * Math.PI * (from + (to - from) * progress * progress)) / sampleRate
      wet += (rng.next() * 2 - 1 - wet) * 0.2
      const envelope = Math.sin(Math.PI * Math.sqrt(progress)) ** 2
      samples[start + index] += (Math.sin(phase) + wet * SPLASH) * envelope * loudness
    }
  }
  return samples
}

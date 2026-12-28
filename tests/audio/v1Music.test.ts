import { describe, expect, onTestFinished, test, vi } from 'vitest'
import { WebAudioEngine } from '../../src/audio/engine.ts'
import { SAMPLE_RATE } from '../../src/audio/synth/tone.ts'
import { V1_MUSIC_LEVEL, foldTail, renderV1Loop } from '../../src/audio/v1/render.ts'
import {
  V1_TRACK_IDS,
  barSeconds,
  composeClimax,
  composeTrack,
  loopSeconds,
  scaleOf,
  stepSeconds,
} from '../../src/audio/v1/score.ts'
import { chain, FakeAudioContext } from './fakeAudioContext.ts'
import { FakeOfflineContext, fakeOfflineContexts } from './fakeOfflineContext.ts'

describe('v1 scores', () => {
  test.each(V1_TRACK_IDS)('%s stays in its own scale', (id) => {
    const scale = scaleOf(id)
    const tuned = composeTrack(id).filter((note) => note.voice !== 'drum')
    expect(tuned.length).toBeGreaterThan(0)
    for (const note of tuned) expect(scale).toContain(note.midi % 12)
  })

  test.each(V1_TRACK_IDS)('%s loops after exactly eight bars', (id) => {
    const notes = composeTrack(id)
    expect(loopSeconds(id)).toBeCloseTo(barSeconds(id) * 8)
    const bars = new Set(notes.map((note) => Math.floor(note.time / barSeconds(id) + 1e-6)))
    expect([...bars].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
  })

  test('composes the same song every time', () => {
    expect(composeTrack('menu')).toEqual(composeTrack('menu'))
  })

  test('builds the climax from the backing up an octave and twice the drums', () => {
    const notes = composeTrack('boss')
    const climax = composeClimax('boss', notes)
    const of = (voice: string, list: typeof notes) => list.filter((note) => note.voice === voice)
    expect(of('flute', climax)).toEqual([])
    expect(of('pluck', climax).map((note) => note.midi)).toEqual(of('pluck', notes).map((note) => note.midi + 12))
    const drums = of('drum', climax)
    expect(drums).toHaveLength(of('drum', notes).length * 2)
    const half = stepSeconds('boss') / 2
    for (const { time } of of('drum', notes)) {
      expect(drums.some((drum) => Math.abs(drum.time - time - half) < 1e-9)).toBe(true)
    }
  })
})

describe('v1 loop rendering', () => {
  test('adds the tail past the end back onto the start', () => {
    const folded = foldTail(Float32Array.from([1, 2, 3, 4, 10, 20]), 4)
    expect([...folded]).toEqual([11, 22, 3, 4])
  })

  test('renders past the end and returns one seamless loop', async () => {
    const offline = fakeOfflineContexts()
    const { base, climax } = await renderV1Loop('menu', offline.create)
    const length = Math.round(loopSeconds('menu') * SAMPLE_RATE)
    expect(base).toHaveLength(length)
    expect(climax).toBeNull()
    const [context] = offline.rendered
    expect(context!.length).toBeGreaterThan(length)
    const overhang = context!.oscillators.filter((oscillator) => oscillator.stoppedAt * SAMPLE_RATE > length)
    expect(overhang.length).toBeGreaterThan(0)
    const raw = (await context!.startRendering()).getChannelData()
    expect(base[0]!).toBeCloseTo(foldTail(raw, length)[0]! * V1_MUSIC_LEVEL)
    expect(base[0]!).toBeGreaterThan(raw[0]! * V1_MUSIC_LEVEL)
  })

  test('renders a climax layer only for the boss', async () => {
    const offline = fakeOfflineContexts()
    const { climax } = await renderV1Loop('boss', offline.create)
    expect(climax).toHaveLength(Math.round(loopSeconds('boss') * SAMPLE_RATE))
    expect(offline.rendered).toHaveLength(2)
  })
})

const flush = () => new Promise((done) => setTimeout(done, 0))

function gatedEngine() {
  const gestures = new EventTarget()
  const page = Object.assign(new EventTarget(), { hidden: false })
  const context = new FakeAudioContext()
  const gates: { release(): void; fail(): void }[] = []
  const engine = new WebAudioEngine({
    gestures,
    page,
    defer: () => {},
    createContext: () => context as unknown as AudioContext,
    createOfflineContext: (length, sampleRate) => {
      const offline = new FakeOfflineContext(length, sampleRate)
      const render = offline.startRendering.bind(offline)
      const gate = new Promise<void>((release, fail) => {
        gates.push({ release, fail: () => fail(new Error('no render')) })
      })
      offline.startRendering = () => gate.then(render)
      return offline as unknown as OfflineAudioContext
    },
  })
  return {
    engine,
    context,
    gates,
    start: () => gestures.dispatchEvent(new Event('pointerdown')),
    playing: () => context.loops.filter((source) => !source.stops.length),
    finish: async (index: number) => {
      gates[index]!.release()
      await flush()
    },
  }
}

describe('late v1 renders', () => {
  test('keeps the old track until the new one is ready', async () => {
    const audio = gatedEngine()
    audio.start()
    await audio.finish(0)
    const menu = audio.playing()
    expect(menu).toHaveLength(1)
    audio.engine.setMusic('zone1', false, false)
    audio.engine.setMusic('zone1', false, false)
    expect(audio.playing()).toEqual(menu)
    await audio.finish(1)
    expect(audio.playing()).toHaveLength(1)
    expect(audio.playing()).not.toEqual(menu)
    expect(audio.gates).toHaveLength(2)
  })

  test('drops a render that arrives after the track changed again', async () => {
    const audio = gatedEngine()
    audio.start()
    await audio.finish(0)
    const menu = audio.playing()
    audio.engine.setMusic('zone1', false, false)
    audio.engine.setMusic('menu', false, false)
    await audio.finish(1)
    expect(audio.playing()).toEqual(menu)
    expect(audio.context.loops).toHaveLength(1)
  })

  test('starts only the last of several pending tracks', async () => {
    const audio = gatedEngine()
    audio.start()
    audio.engine.setMusic('zone1', false, false)
    audio.engine.setMusic('zone2', false, false)
    await audio.finish(2)
    await audio.finish(1)
    await audio.finish(0)
    expect(audio.context.loops).toHaveLength(1)
  })

  test('keeps the old track when a render fails, warns once and does not retry', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    onTestFinished(() => warn.mockRestore())
    const audio = gatedEngine()
    audio.start()
    await audio.finish(0)
    const menu = audio.playing()
    audio.engine.setMusic('zone1', false, false)
    audio.gates[1]!.fail()
    await flush()
    audio.engine.setMusic('zone1', false, false)
    expect(audio.playing()).toEqual(menu)
    expect(audio.gates).toHaveLength(2)
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('zone1'), expect.any(Error))
  })

  test('starts nothing when disposed before the render ends', async () => {
    const audio = gatedEngine()
    audio.start()
    audio.engine.dispose()
    await audio.finish(0)
    expect(audio.context.sources).toHaveLength(0)
  })

  test('applies the climax asked for while the boss was rendering', async () => {
    const audio = gatedEngine()
    audio.start()
    await audio.finish(0)
    audio.engine.setMusic('boss', false, false)
    audio.engine.setMusic('boss', true, false)
    await audio.finish(1)
    await audio.finish(2)
    const climax = chain(audio.context.loops.at(-1)!)[0]!
    expect(climax.gain.value).toBe(1)
  })
})

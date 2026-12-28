import { readdirSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { WebAudioEngine } from '../../src/audio/engine.ts'
import { type SfxId } from '../../src/audio/types.ts'
import { FakeAudioContext, FakeGain } from './fakeAudioContext.ts'
import { fakeOfflineContexts } from './fakeOfflineContext.ts'

const flush = () => new Promise((done) => setTimeout(done, 0))

async function setup(load?: (url: string) => Promise<ArrayBuffer>, prepare?: (context: FakeAudioContext) => void) {
  const gestures = new EventTarget()
  const page = Object.assign(new EventTarget(), { hidden: false })
  const context = new FakeAudioContext()
  prepare?.(context)
  const requested: string[] = []
  const engine = new WebAudioEngine({
    gestures,
    page,
    defer: () => {},
    createContext: () => context as unknown as AudioContext,
    createOfflineContext: fakeOfflineContexts().create,
    load: async (url) => {
      requested.push(url)
      return load ? load(url) : new TextEncoder().encode(url).buffer
    },
  })
  gestures.dispatchEvent(new Event('pointerdown'))
  await flush()
  const lastShot = () => context.shots.at(-1)!
  const bufferUrl = () => (lastShot().buffer as { url?: string }).url
  return { engine, context, requested, lastShot, bufferUrl }
}

const V1_CUES: readonly (readonly [SfxId, string, number])[] = [
  ['hit', 'hit', 0.3],
  ['crit', 'crit', 0.45],
  ['kill', 'death', 0.4],
  ['gold', 'coin', 0.35],
  ['shopBuy', 'coin', 0.35],
  ['shieldBreak', 'shield', 0.7],
  ['telegraph', 'warning', 0.9],
  ['uiTest', 'click', 0.6],
  ['click', 'click', 0.6],
  ['heroHit', 'hero-hit', 1],
  ['cast', 'cast', 0.3],
  ['strike', 'strike', 0.45],
  ['blast', 'explosion', 0.45],
  ['heal', 'heal', 0.45],
]

const SYNTH_CUES: readonly SfxId[] = [
  'bossPhase',
  'lowHp',
  'heroDied',
  'levelUp',
  'dropCommon',
  'dropRare',
  'dropLegendary',
  'forgeEnhance',
  'gemSocket',
  'waveStart',
]

describe('v1 samples', () => {
  test.each(V1_CUES)('%s plays %s.mp3 at level %s', async (id, file, level) => {
    const audio = await setup()
    audio.engine.play(id)
    expect(audio.bufferUrl()).toMatch(new RegExp(`assets/sfx/${file}\\.mp3$`))
    const gain = audio.lastShot().output as FakeGain
    expect(gain.gain.value).toBe(level)
  })

  test.each(SYNTH_CUES)('%s keeps the synthesised sound', async (id) => {
    const audio = await setup()
    audio.engine.play(id)
    expect(audio.context.shots).toHaveLength(1)
    expect(audio.bufferUrl()).toBeUndefined()
  })

  test('loads each file once', async () => {
    const audio = await setup()
    expect(new Set(audio.requested).size).toBe(audio.requested.length)
  })

  test('ships exactly the recordings its cues play', () => {
    const played = new Set(V1_CUES.map(([, file]) => `${file}.mp3`))
    const shipped = readdirSync('public/assets/sfx').filter((file) => file.endsWith('.mp3'))
    expect(shipped.sort()).toEqual([...played].sort())
  })

  test.each([
    ['does not load', () => Promise.reject(new Error('404')), undefined],
    ['does not decode', undefined, () => Promise.reject(new Error('bad'))],
  ])('falls back to the synth when a file %s', async (_, load, decode) => {
    const audio = await setup(load, (context) => {
      if (decode) context.decodeAudioData = decode
    })
    for (const [index, [id]] of V1_CUES.entries()) {
      audio.context.currentTime = index * 2
      audio.engine.play(id)
    }
    expect(audio.context.shots).toHaveLength(V1_CUES.length)
    for (const shot of audio.context.shots) {
      expect((shot.buffer as { url?: string }).url).toBeUndefined()
    }
  })

  test('synthesises a cue while its file is still loading', async () => {
    const audio = await setup(() => new Promise<ArrayBuffer>(() => {}))
    audio.engine.play('heroHit')
    expect(audio.context.shots).toHaveLength(1)
    expect(audio.bufferUrl()).toBeUndefined()
  })

  test('lets a recording longer than the synth cue play out', async () => {
    const audio = await setup()
    audio.engine.play('hit')
    const first = audio.lastShot()
    audio.context.currentTime = 0.2
    audio.engine.play('levelUp')
    expect(first.stops).toEqual([])
  })
})

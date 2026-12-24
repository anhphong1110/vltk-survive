import { createRng } from '../rules/rng'
import type { Settings } from '../rules/milestones'
import { TRACK_IDS, composeTrack, createSequencer, loopSeconds, type TrackId } from './music'
import { SOUNDS, createVoiceLimiter, type SoundId } from './sfx'
import { playNote } from './synth'

export interface AudioHost {
  window: EventTarget
  document: EventTarget & { readonly hidden: boolean }
  createContext(): AudioContext | null
  load(url: string): Promise<ArrayBuffer>
}

export type Volumes = Pick<Settings, 'music' | 'sfx'>

interface Output {
  context: AudioContext
  music: GainNode
  sfx: GainNode
}

interface Playing {
  bus: GainNode
  origin: number
  sequencer: ReturnType<typeof createSequencer>
}

const TICK_MS = 50
const START_DELAY = 0.05
const FADE = 0.3
const MUSIC_LEVEL = 0.6
const ACTIVATIONS = ['pointerdown', 'pointerup', 'keydown', 'touchend']

export function createAudio() {
  let host: AudioHost | null = null
  let output: Output | null = null
  let blocked = false
  let held = false
  let volumes: Volumes = { music: 1, sfx: 1 }
  let track: TrackId | null = null
  let playing: Playing | null = null
  const buffers = new Map<SoundId, AudioBuffer>()
  const limiter = createVoiceLimiter()

  const silenced = () => held || !!host?.document.hidden

  function sync(): void {
    if (!output) return
    const { context } = output
    const change = silenced() ? context.suspend() : context.resume()
    change.catch(() => {})
  }

  function applyVolumes(): void {
    if (!output) return
    const { context, music, sfx } = output
    music.gain.setValueAtTime(volumes.music * MUSIC_LEVEL, context.currentTime)
    sfx.gain.setValueAtTime(volumes.sfx, context.currentTime)
  }

  function open(from: AudioHost): void {
    try {
      const context = from.createContext()
      if (!context) {
        blocked = true
        return
      }
      const music = context.createGain()
      const sfx = context.createGain()
      music.connect(context.destination)
      sfx.connect(context.destination)
      output = { context, music, sfx }
    } catch {
      blocked = true
      return
    }
    applyVolumes()
    startTrack()
    setInterval(schedule, TICK_MS)
    for (const id of Object.keys(SOUNDS) as SoundId[]) void loadSound(from, output.context, id)
  }

  async function loadSound(from: AudioHost, context: AudioContext, id: SoundId): Promise<void> {
    try {
      const data = await from.load(`${import.meta.env.BASE_URL}assets/sfx/${SOUNDS[id].file}.mp3`)
      buffers.set(id, await context.decodeAudioData(data))
    } catch {
      buffers.delete(id)
    }
  }

  function fadeOut({ context }: Output, { bus }: Playing): void {
    bus.gain.setValueAtTime(1, context.currentTime)
    bus.gain.linearRampToValueAtTime(0, context.currentTime + FADE)
    setTimeout(() => bus.disconnect(), FADE * 2000)
  }

  function startTrack(): void {
    if (!output || !track) return
    if (playing) fadeOut(output, playing)
    const bus = output.context.createGain()
    bus.connect(output.music)
    const notes = composeTrack(track, createRng(TRACK_IDS.indexOf(track) + 1))
    const sequencer = createSequencer(notes, loopSeconds(track))
    playing = { bus, origin: output.context.currentTime + START_DELAY, sequencer }
    schedule()
  }

  function schedule(): void {
    if (!output || !playing || output.context.state !== 'running') return
    const { bus, origin, sequencer } = playing
    for (const { note, at } of sequencer.advance(output.context.currentTime - origin)) {
      playNote(output.context, bus, note, origin + at)
    }
  }

  function unlock(event: Event): void {
    if (!host || blocked || (event as KeyboardEvent).code === 'Escape') return
    if (!output) open(host)
    sync()
  }

  return {
    install(next: AudioHost): void {
      host = next
      for (const type of ACTIVATIONS) next.window.addEventListener(type, unlock, { capture: true })
      next.document.addEventListener('visibilitychange', sync)
    },
    playTrack(id: TrackId): void {
      if (id === track) return
      track = id
      startTrack()
    },
    play(id: SoundId): void {
      if (!output || silenced() || output.context.state !== 'running') return
      const { context, sfx } = output
      const buffer = buffers.get(id)
      if (!buffer) return
      limiter.play(id, context.currentTime, buffer.duration, () => {
        const source = context.createBufferSource()
        const level = context.createGain()
        source.buffer = buffer
        level.gain.value = SOUNDS[id].level
        source.connect(level).connect(sfx)
        source.onended = () => level.disconnect()
        source.start()
        return () => source.stop()
      })
    },
    hold(next: boolean): void {
      if (next === held) return
      held = next
      sync()
    },
    setVolume(next: Volumes): void {
      volumes = { music: next.music, sfx: next.sfx }
      applyVolumes()
    },
  }
}

export function browserAudioHost(): AudioHost {
  return {
    window,
    document,
    createContext: () => ('AudioContext' in window ? new AudioContext() : null),
    async load(url) {
      const response = await fetch(url)
      if (!response.ok) throw new Error(`${response.status} ${url}`)
      return response.arrayBuffer()
    },
  }
}

export const audio = createAudio()

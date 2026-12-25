import type { SimEvent } from '../sim/world'
import { birthSamples } from './birthSound'

export type SoundId =
  | 'hit'
  | 'crit'
  | 'death'
  | 'strike'
  | 'explosion'
  | 'heroHit'
  | 'shield'
  | 'coin'
  | 'cast'
  | 'attack'
  | 'block'
  | 'heal'
  | 'warning'
  | 'click'
  | 'birth'

export interface Sound {
  source: string | ((sampleRate: number) => Float32Array<ArrayBuffer>)
  level: number
  priority: number
  gap: number
}

const URGENT = 2
const GAP = 0.05

const sound = (source: Sound['source'], level: number, priority = 0, gap = GAP): Sound => ({ source, level, priority, gap })

export const SOUNDS: Record<SoundId, Sound> = {
  hit: sound('hit', 0.3),
  crit: sound('crit', 0.45),
  death: sound('death', 0.4),
  strike: sound('strike', 0.45),
  explosion: sound('explosion', 0.45),
  heroHit: sound('hero-hit', 1, URGENT),
  shield: sound('shield', 0.7, URGENT),
  coin: sound('coin', 0.35, 0, 0.08),
  cast: sound('cast', 0.3, 0, 0.08),
  attack: sound('attack', 0.25, 0, 0.08),
  block: sound('block', 0.45),
  heal: sound('heal', 0.45),
  warning: sound('warning', 0.9, URGENT, 0.2),
  click: sound('click', 0.6, 1),
  birth: sound(birthSamples, 0.5, 0, 0.25),
}

export function soundFor(event: SimEvent): SoundId {
  switch (event.type) {
    case 'enemyHit':
      return event.crit ? 'crit' : 'hit'
    case 'enemyDeath':
      return 'death'
    case 'lineStrike':
      return 'strike'
    case 'shieldHit':
      return 'shield'
    case 'pickup':
      return 'coin'
    case 'buff':
      return 'heal'
    case 'skyBolt':
    case 'arc':
      return 'strike'
    default:
      return event.type
  }
}

export const MAX_VOICES = 12

interface Voice {
  priority: number
  startedAt: number
  endsAt: number
  stop(): void
}

export function createVoiceLimiter() {
  let voices: Voice[] = []
  const lastStarts = new Map<SoundId, number>()

  function makeRoom(priority: number): boolean {
    if (voices.length < MAX_VOICES) return true
    const [weakest] = [...voices].sort((a, b) => a.priority - b.priority || a.startedAt - b.startedAt)
    if (weakest.priority >= priority && priority < URGENT) return false
    weakest.stop()
    voices = voices.filter((voice) => voice !== weakest)
    return true
  }

  return {
    play(id: SoundId, now: number, duration: number, start: () => () => void): void {
      const { priority, gap } = SOUNDS[id]
      if (now - (lastStarts.get(id) ?? -Infinity) < gap) return
      voices = voices.filter((voice) => voice.endsAt > now)
      if (!makeRoom(priority)) return
      lastStarts.set(id, now)
      voices.push({ priority, startedAt: now, endsAt: now + duration, stop: start() })
    },
  }
}

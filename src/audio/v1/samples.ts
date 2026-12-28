import type { SfxId } from '../types.ts'

export interface Sample {
  readonly file: string
  readonly level: number
}

export const SAMPLES: Readonly<Partial<Record<SfxId, Sample>>> = {
  hit: { file: 'hit', level: 0.3 },
  crit: { file: 'crit', level: 0.45 },
  kill: { file: 'death', level: 0.4 },
  gold: { file: 'coin', level: 0.35 },
  shopBuy: { file: 'coin', level: 0.35 },
  shieldBreak: { file: 'shield', level: 0.7 },
  telegraph: { file: 'warning', level: 0.9 },
  uiTest: { file: 'click', level: 0.6 },
  click: { file: 'click', level: 0.6 },
  heroHit: { file: 'hero-hit', level: 1 },
  cast: { file: 'cast', level: 0.3 },
  strike: { file: 'strike', level: 0.45 },
  blast: { file: 'explosion', level: 0.45 },
  heal: { file: 'heal', level: 0.45 },
}

export async function loadSamples(
  context: AudioContext,
  load: (url: string) => Promise<ArrayBuffer>,
  buffers: Map<string, AudioBuffer>,
): Promise<void> {
  const files = new Set(Object.values(SAMPLES).map((sample) => sample.file))
  await Promise.all(
    [...files].map(async (file) => {
      try {
        const data = await load(`${import.meta.env.BASE_URL}assets/sfx/${file}.mp3`)
        buffers.set(file, await context.decodeAudioData(data))
      } catch {
        buffers.delete(file)
      }
    }),
  )
}

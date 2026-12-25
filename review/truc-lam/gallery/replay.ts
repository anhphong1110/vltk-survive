import { replay } from './journey'
import type { Gallery } from './store'

export function replayRun({ journey, config }: Gallery) {
  journey.set(replay(journey.get()))
  config.set({ stage: 1, skill: 'lienLoi', rank: 1, variant: undefined, relics: false })
}

import { applyEvent, type Progress, type RunEvent, type Settings } from '../rules/milestones'
import type { Store } from './store'

export type Notice = { type: 'corrupt' | 'unavailable' | 'unsaved' } | { type: 'unlocked'; characterId: string }

export interface Session {
  readonly progress: Progress
  record(event: RunEvent): string[]
  updateSettings(settings: Settings): void
  takeNotices(): Notice[]
}

export function createSession(store: Store): Session {
  const loaded = store.load()
  let progress = loaded.progress
  let notices: Notice[] = loaded.warning ? [{ type: loaded.warning }] : []
  let toldProgressIsTemporary = loaded.warning === 'unavailable'

  const persist = (next: Progress) => {
    progress = next
    if (store.save(progress) || toldProgressIsTemporary) return
    toldProgressIsTemporary = true
    notices.push({ type: 'unsaved' })
  }

  return {
    get progress() {
      return progress
    },
    record(event) {
      const { progress: next, newlyUnlocked } = applyEvent(progress, event)
      notices.push(...newlyUnlocked.map((characterId) => ({ type: 'unlocked' as const, characterId })))
      persist(next)
      return newlyUnlocked
    },
    updateSettings(settings) {
      persist({ ...progress, settings })
    },
    takeNotices() {
      const taken = notices
      notices = []
      return taken
    },
  }
}

export function browserStorage(host: { readonly localStorage: Storage } = window): Storage | null {
  try {
    return host.localStorage
  } catch {
    return null
  }
}

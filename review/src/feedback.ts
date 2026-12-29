import { SECTION_NAMES, type ReviewItem } from './catalog.ts'

export const FEEDBACK_KEY = 'voNhanReview'

export interface Mark {
  readonly marked: boolean
  readonly note: string
}

type Store = Pick<Storage, 'getItem' | 'setItem'>

export interface Feedback {
  of(id: string): Mark
  set(id: string, mark: Mark): boolean
  text(): string
}

const NO_MARK: Mark = { marked: false, note: '' }

const isMark = (value: unknown): value is Mark => {
  const mark = value as Partial<Mark> | null
  return typeof mark?.marked === 'boolean' && typeof mark.note === 'string'
}

function load(storage: Store | null): Map<string, Mark> {
  try {
    const saved: unknown = JSON.parse(storage?.getItem(FEEDBACK_KEY) ?? '{}')
    return new Map(Object.entries(saved as Record<string, unknown>).filter((entry): entry is [string, Mark] =>
      isMark(entry[1])))
  } catch {
    return new Map()
  }
}

export function createFeedback(storage: Store | null, items: readonly ReviewItem[]): Feedback {
  const marks = load(storage)
  const of = (id: string) => marks.get(id) ?? NO_MARK
  return {
    of,
    set(id, mark) {
      marks.set(id, mark)
      if (!storage) return false
      try {
        storage.setItem(FEEDBACK_KEY, JSON.stringify(Object.fromEntries(marks)))
        return true
      } catch {
        return false
      }
    },
    text: () => items
      .filter(({ id }) => of(id).marked)
      .map(({ section, id, name }) => `${SECTION_NAMES[section]} · ${name}: ${of(id).note.replace(/\s+/g, ' ').trim()}`)
      .join('\n'),
  }
}

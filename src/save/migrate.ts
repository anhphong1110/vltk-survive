import { CHARACTERS } from '../data/characters'
import { GEAR } from '../data/gear'
import { GEAR_SETS } from '../data/gearSets'
import { RELICS } from '../data/relics'

export function migrate(value: unknown): unknown {
  if (!isRecord(value)) return value
  return withKnownCollection(toVersionThree(toVersionTwo(value)))
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function toVersionTwo(saved: Record<string, unknown>): Record<string, unknown> {
  return saved.version === 1 ? { ...saved, version: 2, relics: [] } : saved
}

function toVersionThree(saved: Record<string, unknown>): Record<string, unknown> {
  return saved.version === 2 ? { ...saved, version: 3, foundGear: [], firstFullSet: {} } : saved
}

function withKnownCollection(saved: Record<string, unknown>): Record<string, unknown> {
  if (saved.version !== 3) return saved
  return {
    ...saved,
    relics: knownIds(saved.relics, RELICS),
    foundGear: knownIds(saved.foundGear, GEAR),
    firstFullSet: knownFirstFullSet(saved.firstFullSet),
  }
}

function knownIds(saved: unknown, catalog: readonly { id: string }[]): string[] {
  const listed: unknown[] = Array.isArray(saved) ? saved : []
  return catalog.map((entry) => entry.id).filter((id) => listed.includes(id))
}

function knownFirstFullSet(saved: unknown) {
  const listed = isRecord(saved) ? saved : {}
  return Object.fromEntries(
    GEAR_SETS.flatMap(({ id }) => {
      const character = CHARACTERS.find((candidate) => candidate.id === listed[id])
      return character ? [[id, character.id]] : []
    }),
  )
}

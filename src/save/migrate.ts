import { RELICS } from '../data/relics'

export function migrate(value: unknown): unknown {
  if (!isRecord(value)) return value
  const current = value.version === 1 ? { ...value, version: 2, relics: [] } : value
  return current.version === 2 ? { ...current, relics: knownRelics(current.relics) } : current
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function knownRelics(saved: unknown) {
  const listed: unknown[] = Array.isArray(saved) ? saved : []
  return RELICS.map((relic) => relic.id).filter((id) => listed.includes(id))
}

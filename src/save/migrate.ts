import { RELICS } from '../data/relics'

export function migrate(value: unknown): unknown {
  if (!isRecord(value)) return value
  const current = value.version === 1 ? { ...value, version: 2, relics: [] } : value
  return Array.isArray(current.relics) ? { ...current, relics: knownRelics(current.relics) } : current
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function knownRelics(saved: unknown[]) {
  return RELICS.map((relic) => relic.id).filter((id) => saved.includes(id))
}

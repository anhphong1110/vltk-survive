import type { OwnedSkill } from './build'

const MAX_SLOTS = 6
const MAX_MERGE_LEVEL = 4

export function addSkill(owned: OwnedSkill[], incoming: OwnedSkill): OwnedSkill[] | null {
  if (owned.length < MAX_SLOTS) return [...owned, incoming]
  const slot = owned.findIndex((skill) => canMerge(skill, incoming))
  if (slot < 0) return null
  return owned.with(slot, levelUp(owned[slot]))
}

export function mergeAt(owned: OwnedSkill[], a: number, b: number): OwnedSkill[] | null {
  const kept = Math.min(a, b)
  const removed = Math.max(a, b)
  if (kept === removed || !owned[kept] || !owned[removed] || !canMerge(owned[kept], owned[removed])) return null
  return owned.with(kept, levelUp(owned[kept])).toSpliced(removed, 1)
}

function canMerge(a: OwnedSkill, b: OwnedSkill): boolean {
  return a.skillId === b.skillId && a.level === b.level && a.level < MAX_MERGE_LEVEL
}

function levelUp(skill: OwnedSkill): OwnedSkill {
  return { ...skill, level: (skill.level + 1) as OwnedSkill['level'] }
}

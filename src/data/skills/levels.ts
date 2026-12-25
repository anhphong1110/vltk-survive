import { MAX_SKILL_RANK, RANKS_PER_FORM } from '../../rules/form'
import type { SkillLevel, SkillLevels } from '../types'

const DAMAGE_SCALE = [1, 1.4, 2, 2.8] as const
export const COOLDOWN_SCALE = [1, 0.95, 0.9, 0.85] as const

export function levels(base: SkillLevel, level2Shape: Partial<Pick<SkillLevel, 'radius' | 'count'>>): SkillLevels {
  return Array.from({ length: MAX_SKILL_RANK }, (_, index) => ({
    ...base,
    ...(index >= RANKS_PER_FORM ? level2Shape : {}),
    damage: Number((base.damage * scaleAt(DAMAGE_SCALE, index)).toFixed(1)),
    cooldown: Number((base.cooldown * scaleAt(COOLDOWN_SCALE, index)).toFixed(2)),
  }))
}

function scaleAt(anchors: readonly number[], index: number): number {
  const from = Math.floor(index / RANKS_PER_FORM)
  const step = (index % RANKS_PER_FORM) / RANKS_PER_FORM
  return step === 0 ? anchors[from] : anchors[from] * (anchors[from + 1] / anchors[from]) ** step
}

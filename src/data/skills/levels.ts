import type { SkillLevel, SkillLevels } from '../types'

const DAMAGE_SCALE = [1, 1.4, 2, 2.8] as const
export const COOLDOWN_SCALE = [1, 0.95, 0.9, 0.85] as const

export function levels(base: SkillLevel, level2Shape: Partial<Pick<SkillLevel, 'radius' | 'count'>>): SkillLevels {
  const at = (index: 0 | 1 | 2 | 3): SkillLevel => ({
    ...base,
    ...(index > 0 ? level2Shape : {}),
    damage: Math.round(base.damage * DAMAGE_SCALE[index]),
    cooldown: Number((base.cooldown * COOLDOWN_SCALE[index]).toFixed(2)),
  })
  return [at(0), at(1), at(2), at(3)]
}

export type SkillRank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10

export type Form = 1 | 2 | 3 | 4

export const MAX_SKILL_RANK = 10

export const RANKS_PER_FORM = 3

export const FORM_RANKS: readonly SkillRank[] = [1, 4, 7, 10]

export const VARIANT_RANK = FORM_RANKS[1]

export const formOf = (level: SkillRank): Form => (Math.floor((level - 1) / RANKS_PER_FORM) + 1) as Form

import type { SkillId } from '../../../contracts/skills.ts'
import type { SkillLook } from '../skillClips.ts'
import { BUFF_LOOKS } from './buffs.ts'
import { FIELD_SKILL_LOOKS } from './fields.ts'
import { STRIKE_LOOKS } from './strikes.ts'

export const HUYEN_LOI_LOOKS: Partial<Record<SkillId, SkillLook>> = {
  ...STRIKE_LOOKS,
  ...FIELD_SKILL_LOOKS,
  ...BUFF_LOOKS,
}

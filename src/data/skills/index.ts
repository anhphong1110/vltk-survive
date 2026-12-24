import type { SkillDef } from '../types'
import { HOA_SKILLS } from './hoa'
import { KIM_SKILLS } from './kim'
import { MOC_SKILLS } from './moc'
import { THO_SKILLS } from './tho'
import { THUY_SKILLS } from './thuy'

export const SKILLS: readonly SkillDef[] = [...KIM_SKILLS, ...MOC_SKILLS, ...THUY_SKILLS, ...HOA_SKILLS, ...THO_SKILLS]

const SKILLS_BY_ID = new Map(SKILLS.map((skill) => [skill.id, skill]))

export function skillById(id: string): SkillDef {
  const skill = SKILLS_BY_ID.get(id)
  if (!skill) throw new Error(`Unknown skill: ${id}`)
  return skill
}

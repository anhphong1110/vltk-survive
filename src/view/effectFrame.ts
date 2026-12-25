import type { EffectFrame } from '../art/effects/frame'
import { SKILL_GLYPHS } from '../art/effects/motifs'
import { level3EffectOf, type VariantId } from '../data/variants'
import { formOf, type SkillRank } from '../rules/form'
import type { Point } from '../sim/arena'
import { skillColor } from './colors'

export const headingFrom = (hero: Point, at: Point) => (at.x < hero.x ? Math.PI : 0)

export function dressFrame(frame: EffectFrame, skillId: string, level: SkillRank, variant?: VariantId): EffectFrame {
  frame.form = formOf(level)
  frame.color = skillColor(skillId)
  frame.glyph = SKILL_GLYPHS[skillId]
  frame.trait = level3EffectOf(skillId, variant)
  return frame
}

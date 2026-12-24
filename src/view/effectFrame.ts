import type { EffectFrame, Level } from '../art/effects/frame'
import { SKILL_GLYPHS } from '../art/effects/motifs'
import { skillById } from '../data/skills'
import type { Point } from '../sim/arena'
import { skillColor } from './colors'

export const headingFrom = (hero: Point, at: Point) => (at.x < hero.x ? Math.PI : 0)

export function dressFrame(frame: EffectFrame, skillId: string, level: Level): EffectFrame {
  frame.level = level
  frame.color = skillColor(skillId)
  frame.glyph = SKILL_GLYPHS[skillId]
  frame.trait = skillById(skillId).level3Effect
  return frame
}

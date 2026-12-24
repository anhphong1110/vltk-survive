import { ELEMENT_COLORS } from '../art/palette'
import { elementOfSect } from '../data/sects'
import { skillById } from '../data/skills'

export { ELEMENT_COLORS }

export const COLORS = {
  white: 0xffffff,
  black: 0x000000,
  danger: 0xff3030,
  health: 0xd8443c,
  dash: 0x8fd8ff,
  silver: 0xd8dde6,
  heal: 0x7dff8a,
  trunk: 0x7a5230,
  clay: 0xc8743c,
} as const

export function skillColor(skillId: string): number {
  return ELEMENT_COLORS[elementOfSect(skillById(skillId).sect)]
}

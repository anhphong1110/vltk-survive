import { elementOfSect } from '../data/sects'
import { skillById } from '../data/skills'
import type { Element } from '../data/types'

export const ELEMENT_COLORS: Record<Element, number> = {
  kim: 0xf4e3a1,
  moc: 0x4fbf5a,
  thuy: 0x3f9bff,
  hoa: 0xff8a2a,
  tho: 0xd99a2b,
}

export const COLORS = {
  ground: 0x1d241f,
  groundLine: 0x2a342c,
  border: 0x6b5a3a,
  white: 0xffffff,
  black: 0x000000,
  danger: 0xff3030,
  health: 0xd8443c,
  dash: 0x8fd8ff,
  silver: 0xd8dde6,
  heal: 0x7dff8a,
  trunk: 0x7a5230,
} as const

export function skillColor(skillId: string): number {
  return ELEMENT_COLORS[elementOfSect(skillById(skillId).sect)]
}

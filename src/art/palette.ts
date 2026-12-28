import type { ElementId } from '../contracts/elements.ts'

export const ELEMENT_COLORS: Readonly<Record<ElementId, number>> = {
  kim: 0xf4e3a1,
  moc: 0x4fbf5a,
  thuy: 0x3f9bff,
  hoa: 0xff8a2a,
  tho: 0xd99a2b,
}

export const SCARF_COLORS: Readonly<Record<ElementId, string>> = {
  kim: '#f2efe0',
  moc: '#4fbf5a',
  thuy: '#3f9bff',
  hoa: '#e8442a',
  tho: '#d99a2b',
}

export const tintOf = (color: string) => Number.parseInt(color.slice(1), 16)

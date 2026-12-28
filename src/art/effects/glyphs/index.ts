import { CREATURE_GLYPHS } from './creatures.ts'
import { NATURE_GLYPHS } from './nature.ts'
import { WEAPON_GLYPHS } from './weapons.ts'

export const GLYPHS = { ...WEAPON_GLYPHS, ...NATURE_GLYPHS, ...CREATURE_GLYPHS }

export type Glyph = keyof typeof GLYPHS

export const GLYPH_ATLAS = 'glyphs'

export const GLYPH_PALETTE = { '.': 'transparent', '#': '#ffffff', '+': '#d0d0d0', '-': '#8c8c8c' }

export const isGlyph = (shape: string): shape is Glyph => Object.hasOwn(GLYPHS, shape)

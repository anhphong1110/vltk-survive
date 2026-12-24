import type { Element } from '../data/types'
import { CLEAR, INK } from './pixels'

export const ELEMENT_COLORS: Record<Element, number> = {
  kim: 0xf4e3a1,
  moc: 0x4fbf5a,
  thuy: 0x3f9bff,
  hoa: 0xff8a2a,
  tho: 0xd99a2b,
}

export const ELEMENT_EYES: Record<Element, { bright: string; dim: string }> = {
  kim: { bright: '#fff6c2', dim: '#c9b45e' },
  moc: { bright: '#9dff7a', dim: '#2f8f3c' },
  thuy: { bright: '#7fd4ff', dim: '#2262c4' },
  hoa: { bright: '#ff7a2a', dim: '#b22a14' },
  tho: { bright: '#ffc23a', dim: '#9a6212' },
}

export const BASE_PALETTE: Record<string, string> = {
  [CLEAR]: 'transparent',
  [INK]: '#150f16',
}

export const BOLT = {
  core: 0xfffbe6,
  mid: 0xffd45e,
  edge: 0xe0901f,
  glow: 0xffa42a,
} as const

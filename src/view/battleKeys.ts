import type { Side } from '../rules/buffs'
import { buffSide } from './pointer'

export interface BattleState {
  over: boolean
  paused: boolean
  training?: boolean
}

export type BattleCommand = 'pause' | 'continue' | 'control' | 'arts' | 'gear'

const CONTINUE_KEYS = ['Enter', 'NumpadEnter']
const CONTINUE_CLICK_DELAY = 0.6
const TRAINING_PAGES: Partial<Record<string, BattleCommand>> = { KeyK: 'arts', KeyB: 'gear' }

export function battleKey(code: string, repeat: boolean, { over, paused, training }: BattleState): BattleCommand | null {
  if (code === 'Escape') return repeat || over || paused ? null : 'pause'
  const page = training ? TRAINING_PAGES[code] : undefined
  if (page) return repeat || over || paused ? null : page
  if (CONTINUE_KEYS.includes(code)) return over && !repeat ? 'continue' : null
  const repeatedDash = code === 'Space' && repeat
  return over || paused || repeatedDash ? null : 'control'
}

export function battleClick({ over, sinceOver }: BattleState & { sinceOver: number }): BattleCommand | null {
  return over && sinceOver >= CONTINUE_CLICK_DELAY ? 'continue' : null
}

export function battleBuff(click: { button: number; ctrlKey: boolean }, { over, paused }: BattleState): Side | null {
  return over || paused ? null : buffSide(click)
}

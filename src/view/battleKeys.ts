import type { Side } from '../rules/buffs'
import { buffSide } from './pointer'

export interface BattleState {
  over: boolean
  paused: boolean
  training?: boolean
}

export type BattleCommand = 'pause' | 'continue' | 'control' | 'arts'

const CONTINUE_KEYS = ['Enter', 'NumpadEnter']
const CONTINUE_CLICK_DELAY = 0.6

export function battleKey(code: string, repeat: boolean, { over, paused, training }: BattleState): BattleCommand | null {
  if (code === 'Escape') return repeat || over || paused ? null : 'pause'
  if (code === 'KeyK' && training) return repeat || over || paused ? null : 'arts'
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

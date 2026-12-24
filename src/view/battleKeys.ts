export interface BattleState {
  over: boolean
  paused: boolean
}

export type BattleCommand = 'pause' | 'continue' | 'control'

const CONTINUE_KEYS = ['Enter', 'NumpadEnter']

export function battleKey(code: string, repeat: boolean, { over, paused }: BattleState): BattleCommand | null {
  if (code === 'Escape') return repeat || over || paused ? null : 'pause'
  if (CONTINUE_KEYS.includes(code)) return over && !repeat ? 'continue' : null
  const repeatedDash = code === 'Space' && repeat
  return over || paused || repeatedDash ? null : 'control'
}

export function battleClick({ over }: BattleState): BattleCommand | null {
  return over ? 'continue' : null
}

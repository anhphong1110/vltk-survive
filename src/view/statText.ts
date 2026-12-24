import type { Stats } from '../data/types'

const LABELS: Record<keyof Stats, (value: number) => string> = {
  hp: (value) => `Máu ${signed(value)}`,
  armor: (value) => `Giáp ${signed(value)}`,
  damage: (value) => `Sát thương ${signed(value)}%`,
  attackSpeed: (value) => `Tốc đánh ${signed(value)}%`,
  range: (value) => `Tầm đánh ${signed(value)}%`,
  speed: (value) => `Tốc chạy ${signed(value)}`,
  crit: (value) => `Chí mạng ${signed(value * 100)}%`,
  leech: (value) => `Hút máu ${signed(value * 100)}%`,
  dashCooldown: (value) => `Hồi khinh công ${signed(value)} giây`,
  luck: (value) => `May mắn ${signed(value)}`,
}

export function modifierText(modifiers: Partial<Stats>): string {
  return Object.entries(modifiers)
    .map(([stat, value]) => LABELS[stat as keyof Stats](value))
    .join(' · ')
}

function signed(value: number): string {
  const rounded = Math.round(value * 10) / 10
  return `${rounded > 0 ? '+' : ''}${String(rounded).replace('.', ',')}`
}

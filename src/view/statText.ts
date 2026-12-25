import type { Stats } from '../data/types'
import type { StatChange } from '../rules/gear'

const COMPARED: Record<keyof Stats, { name: string; scale: number; unit: string }> = {
  hp: { name: 'Máu', scale: 1, unit: '' },
  armor: { name: 'Giáp', scale: 1, unit: '' },
  damage: { name: 'Sát thương', scale: 1, unit: '' },
  attackSpeed: { name: 'Tốc đánh', scale: 1, unit: '' },
  range: { name: 'Tầm đánh', scale: 1, unit: '' },
  speed: { name: 'Tốc chạy', scale: 1, unit: '' },
  crit: { name: 'Chí mạng', scale: 100, unit: '%' },
  leech: { name: 'Hút máu', scale: 100, unit: '%' },
  dashCooldown: { name: 'Hồi khinh công', scale: 1, unit: ' giây' },
  luck: { name: 'May mắn', scale: 1, unit: '' },
}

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

export function compareText({ stat, from, to }: StatChange): string {
  const { name, scale, unit } = COMPARED[stat]
  return `${name} ${formatNumber(from * scale)}${unit} → ${formatNumber(to * scale)}${unit}`
}

export function formatNumber(value: number): string {
  return String(Math.round(value * 10) / 10).replace('.', ',')
}

function signed(value: number): string {
  return `${Math.round(value * 10) > 0 ? '+' : ''}${formatNumber(value)}`
}

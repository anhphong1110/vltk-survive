import type { Enemy } from './enemies'

export interface Attacker {
  enemy: Enemy
  id: number
}

export function attackerOf(enemy: Enemy): Attacker {
  return { enemy, id: enemy.id }
}

export function living(attacker: Attacker | null): Enemy | null {
  if (!attacker) return null
  const { enemy, id } = attacker
  return !enemy.dead && enemy.id === id ? enemy : null
}

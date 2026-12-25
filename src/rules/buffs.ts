import { BUFF_COOLDOWN, BUFF_DURATION, buffById, type BuffDef, type BuffId } from '../data/buffs'

export type Side = 0 | 1

export interface BuffChoice {
  id: BuffId
  level: number
}

export type BuffLoadout = readonly [BuffChoice | null, BuffChoice | null]

export interface BuffSlot extends BuffChoice {
  remaining: number
  cooldown: number
}

export function readySlot({ id, level }: BuffChoice): BuffSlot {
  return { id, level, remaining: 0, cooldown: 0 }
}

export function activate(slot: BuffSlot): boolean {
  if (slot.cooldown > 0) return false
  slot.remaining = BUFF_DURATION
  slot.cooldown = BUFF_COOLDOWN
  return true
}

export function activeBonus(slots: readonly (BuffSlot | null)[], stat: BuffDef['stat']): number {
  return slots.reduce((total, slot) => {
    if (!slot || slot.remaining === 0) return total
    const def = buffById(slot.id)
    return def.stat === stat ? total + (def.values[slot.level - 1] ?? 0) : total
  }, 0)
}

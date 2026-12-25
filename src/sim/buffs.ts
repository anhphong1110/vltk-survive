import type { BuffDef } from '../data/buffs'
import { activate, activeBonus } from '../rules/buffs'
import { countdown } from './arena'
import { relieve } from './manuals'
import type { Input, World } from './world'

export function stepBuffs(world: World, input: Input): void {
  const { x, y } = world.hero
  world.buffs.forEach((slot, side) => {
    if (!slot) return
    slot.remaining = countdown(slot.remaining)
    slot.cooldown = countdown(slot.cooldown)
    if (!input.buffs[side] || !activate(slot)) return
    world.events.push({ type: 'buff', x, y, id: slot.id })
    relieve(world)
  })
}

export function buffBonus(world: World, stat: BuffDef['stat']): number {
  return activeBonus(world.buffs, stat)
}

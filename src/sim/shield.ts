import { STEP, countdown } from './arena'
import { neigongOf } from './neigong'
import type { World } from './world'

export function shieldCapacity(world: World): number {
  return (neigongOf(world).shield?.capacity ?? 0) * world.hero.maxHp
}

export function stepShield(world: World): void {
  const { hero } = world
  const { shield } = neigongOf(world)
  if (!shield) return
  hero.shieldDelay = countdown(hero.shieldDelay)
  if (hero.shieldDelay > 0) return
  const capacity = shieldCapacity(world)
  if (hero.shield >= capacity) return
  hero.shield = Math.min(capacity, hero.shield + shield.regenPerSecond * hero.maxHp * STEP)
}

export function absorbWithShield(world: World, amount: number): number {
  const { hero } = world
  hero.shieldDelay = neigongOf(world).shield?.delay ?? 0
  const absorbed = Math.min(hero.shield, amount)
  if (absorbed === 0) return amount
  hero.shield -= absorbed
  world.events.push({ type: 'shieldHit', x: hero.x, y: hero.y, amount: absorbed })
  return amount - absorbed
}

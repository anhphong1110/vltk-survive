import type { Offer } from '../../src/rules/shop'
import { createBattle, startRun, type Run } from '../../src/sim/run'
import type { World } from '../../src/sim/world'

export function offer(overrides: Partial<Offer> = {}): Offer {
  return { kind: 'skill', id: 'lienLoi', level: 1, price: 18, locked: false, sold: false, ...overrides }
}

export function inShop(overrides: Partial<Run> = {}, offers: Offer[] = [offer(), offer(), offer(), offer()]): Run {
  return { ...startRun('truongCo', 'dungHop', 1), phase: 'shop', shop: { offers, rerolls: 0 }, ...overrides }
}

export function clearedWorld(run: Run, collected = 0): World {
  const world = createBattle(run)
  world.status = 'cleared'
  world.collected = collected
  return world
}

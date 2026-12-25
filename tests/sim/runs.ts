import { gearById } from '../../src/data/gear'
import type { Offer } from '../../src/rules/shop'
import { createBattle, startRun, type Run } from '../../src/sim/run'
import type { World } from '../../src/sim/world'

export function offer(overrides: Partial<Offer> = {}): Offer {
  const gearId = overrides.gearId ?? 'canGoTao'
  const price = { thuong: 60, quy: 180, hiem: 500 }[gearById(gearId).rarity]
  return { gearId, price, locked: false, sold: false, ...overrides }
}

const DEFAULT_OFFERS = ['canGoTao', 'aoVaiTho', 'nonLaRong', 'giayCo']

export function inShop(overrides: Partial<Run> = {}, offers: Offer[] = DEFAULT_OFFERS.map((gearId) => offer({ gearId }))): Run {
  return { ...startRun('truongCo', 'chinhTong', 1), phase: 'rest', shop: { offers, rerolls: 0 }, ...overrides }
}

export function clearedWorld(run: Run, collected = 0): World {
  const world = createBattle(run)
  world.status = 'cleared'
  world.collected = collected
  return world
}

import { GEAR, gearById, gearPrice } from '../data/gear'
import type { GearDef, Rarity } from '../data/types'
import type { Worn } from './gear'
import type { Rng } from './rng'

export interface Offer {
  gearId: string
  price: number
  locked: boolean
  sold: boolean
}

export interface ShopState {
  offers: Offer[]
  rerolls: number
}

export interface ShopContext {
  wave: number
  luck: number
  worn: Worn
}

export const OFFER_COUNT = 4

export function rerollPrice(wave: number, rerolls: number): number {
  return 10 + 3 * wave + 10 * rerolls
}

export function rarityChances(wave: number, luck: number): Record<Rarity, number> {
  const hiem = Math.min(0.25, 0.02 * (wave - 1) + 0.003 * luck)
  const quy = Math.min(0.5, 0.1 + 0.06 * (wave - 1) + 0.005 * luck)
  return { hiem, quy, thuong: 1 - hiem - quy }
}

export function openShop(previous: ShopState | null, context: ShopContext, rng: Rng): ShopState {
  const kept = previous?.offers.map((offer) => (offer.locked && !offer.sold ? offer : null)) ?? []
  const taken = new Set<string>([...Object.values(context.worn), ...kept.flatMap((offer) => (offer ? [offer.gearId] : []))])
  const offers = Array.from({ length: OFFER_COUNT }, (_, index) => {
    const offer = kept[index] ?? drawOffer(context, taken, rng)
    taken.add(offer.gearId)
    return offer
  })
  return { offers, rerolls: 0 }
}

function drawOffer(context: ShopContext, taken: ReadonlySet<string>, rng: Rng): Offer {
  const free = GEAR.filter((gear) => !taken.has(gear.id))
  const rarity = drawRarity(rarityChances(context.wave, context.luck), rng)
  const ofRarity = free.filter((gear) => gear.rarity === rarity)
  return offerFor(rng.pick<GearDef>(ofRarity.length > 0 ? ofRarity : free).id)
}

function drawRarity(chances: Record<Rarity, number>, rng: Rng): Rarity {
  const roll = rng.next()
  if (roll < chances.hiem) return 'hiem'
  return roll < chances.hiem + chances.quy ? 'quy' : 'thuong'
}

function offerFor(gearId: string): Offer {
  return { gearId, price: gearPrice(gearById(gearId).rarity), locked: false, sold: false }
}

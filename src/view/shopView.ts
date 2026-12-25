import { gearById } from '../data/gear'
import { GEAR_SLOTS, type GearSlot, type Rarity } from '../data/types'
import { compareGear, refundFor, wornAt } from '../rules/gear'
import { rerollPrice, type Offer } from '../rules/shop'
import { buy, reroll, toggleLock, type Run } from '../sim/run'
import { compareText, modifierText } from './statText'

export const SLOT_NAMES: Record<GearSlot, string> = {
  weapon: 'Vũ khí',
  robe: 'Áo',
  hat: 'Mũ',
  boots: 'Giày',
  charm: 'Trang sức',
}

export const RARITY_NAMES: Record<Rarity, string> = { thuong: 'Thường', quy: 'Quý', hiem: 'Hiếm' }

export interface OfferView {
  gearId: string
  name: string
  kind: string
  rarity: Rarity
  comparison: string[]
  price: number
  refund: number
  locked: boolean
  canLock: boolean
  canBuy: boolean
  buyLabel: string
}

export interface WornView {
  slot: string
  gearId: string | null
  name: string | null
  description: string
}

export interface ShopView {
  wave: number
  gold: number
  offers: OfferView[]
  worn: WornView[]
  rerollPrice: number
  canReroll: boolean
}

export function shopView(run: Run): ShopView {
  const shop = run.shop!
  return {
    wave: run.wave,
    gold: run.gold,
    offers: shop.offers.map((offer, index) => offerView(run, offer, index)),
    worn: GEAR_SLOTS.map((slot) => wornView(run, slot)),
    rerollPrice: rerollPrice(run.wave, shop.rerolls),
    canReroll: reroll(run) !== null,
  }
}

function offerView(run: Run, offer: Offer, index: number): OfferView {
  const gear = gearById(offer.gearId)
  const canBuy = buy(run, index) !== null
  return {
    gearId: gear.id,
    name: gear.name,
    kind: `${SLOT_NAMES[gear.slot]} · ${RARITY_NAMES[gear.rarity]}`,
    rarity: gear.rarity,
    comparison: compareGear(gear, wornAt(run.worn, gear.slot)).map(compareText),
    price: offer.price,
    refund: refundFor(run.worn, gear.slot),
    locked: offer.locked,
    canLock: toggleLock(run, index) !== null,
    canBuy,
    buyLabel: canBuy ? 'Mua' : offer.sold ? 'Đã bán' : 'Thiếu vàng',
  }
}

function wornView(run: Run, slot: GearSlot): WornView {
  const gear = wornAt(run.worn, slot)
  return { slot: SLOT_NAMES[slot], gearId: gear?.id ?? null, name: gear?.name ?? null, description: gear ? modifierText(gear.modifiers) : '' }
}

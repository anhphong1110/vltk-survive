import { gearById } from '../data/gear'
import { GEAR_SETS } from '../data/gearSets'
import { GEAR_SLOTS, type GearSlot, type Rarity } from '../data/types'
import { compareGear, refundFor, wornAt, type Worn } from '../rules/gear'
import { setCounts } from '../rules/gearSets'
import { rerollPrice, type Offer } from '../rules/shop'
import { buy, reroll, toggleLock, type Run } from '../sim/run'
import { gearShift, wearing } from './gearPreviewView'
import { elementName, hiddenLine, LINK_NAMES, setSummary, SLOT_NAMES } from './gearText'
import { compareText, modifierText } from './statText'

export const RARITY_NAMES: Record<Rarity, string> = { thuong: 'Thường', quy: 'Quý', hiem: 'Hiếm' }

export interface OfferView {
  gearId: string
  name: string
  kind: string
  rarity: Rarity
  setLine: string
  shift: string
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
  element: string
  hidden: string
  linked: boolean
}

export interface ShopView {
  wave: number
  gold: number
  sets: string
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
    sets: setSummary(run.worn),
    offers: shop.offers.map((offer, index) => offerView(run, offer, index)),
    worn: GEAR_SLOTS.map((slot) => wornView(run, slot)),
    rerollPrice: rerollPrice(run.wave, shop.rerolls),
    canReroll: reroll(run) !== null,
  }
}

function offerView(run: Run, offer: Offer, index: number): OfferView {
  const gear = gearById(offer.gearId)
  const canBuy = buy(run, index) !== null
  const after = wearing(run.worn, gear.id)
  return {
    gearId: gear.id,
    name: gear.name,
    kind: `${SLOT_NAMES[gear.slot]} · ${RARITY_NAMES[gear.rarity]}`,
    rarity: gear.rarity,
    setLine: `${elementName(gear.id)} · ${setProgress(run.worn, after, gear.setId)}`,
    shift: gearShift(run.worn, after),
    comparison: compareGear(gear, wornAt(run.worn, gear.slot)).map(compareText),
    price: offer.price,
    refund: refundFor(run.worn, gear.slot),
    locked: offer.locked,
    canLock: toggleLock(run, index) !== null,
    canBuy,
    buyLabel: canBuy ? 'Mua' : offer.sold ? 'Đã bán' : 'Thiếu vàng',
  }
}

function setProgress(before: Worn, after: Worn, setId?: string): string {
  const set = GEAR_SETS.find(({ id }) => id === setId)
  if (!set) return 'không thuộc bộ'
  return `${set.name} ${setCounts(before)[set.id] ?? 0}→${setCounts(after)[set.id]}`
}

function wornView(run: Run, slot: GearSlot): WornView {
  const gear = wornAt(run.worn, slot)
  const line = hiddenLine(run.worn, slot)
  return {
    slot: SLOT_NAMES[slot],
    gearId: gear?.id ?? null,
    name: gear?.name ?? null,
    description: gear ? modifierText(gear.modifiers) : '',
    element: gear ? elementName(gear.id) : '',
    hidden: line ? `${LINK_NAMES[line.state]}: ${line.bonus}` : '',
    linked: line?.state === 'open',
  }
}

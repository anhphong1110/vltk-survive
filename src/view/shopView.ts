import { characterById } from '../data/characters'
import { itemById } from '../data/items'
import { ELEMENT_NAMES, elementOfSect, sectById } from '../data/sects'
import { skillById } from '../data/skills'
import type { Element, SectId } from '../data/types'
import { RESONANCE_TIERS, computeBuild, type Build, type OwnedSkill } from '../rules/build'
import { generates } from '../rules/elements'
import { rerollPrice, sellPrice, type Offer } from '../rules/shop'
import { buy, merge, reroll, sell, toggleLock, type Run } from '../sim/run'
import { modifierText } from './statText'

export const SKILL_SLOTS = 6

export interface OfferView {
  name: string
  kind: string
  description: string
  price: number
  sect: SectId | null
  locked: boolean
  canLock: boolean
  canBuy: boolean
  buyLabel: string
}

export interface SlotView {
  name: string
  kind: string
  sect: SectId
  sellPrice: number | null
  mergeWith: number | null
}

export interface ShopView {
  wave: number
  coins: number
  itemCount: number
  offers: OfferView[]
  slots: (SlotView | null)[]
  resonance: string[]
  generation: string[]
  rerollPrice: number
  canReroll: boolean
}

export function shopView(run: Run): ShopView {
  const build = computeBuild(characterById(run.characterId), run.mode, run.skills, run.items)
  const shop = run.shop!
  return {
    wave: run.wave,
    coins: run.coins,
    itemCount: run.items.length,
    offers: shop.offers.map((offer, index) => offerView(run, offer, index)),
    slots: Array.from({ length: SKILL_SLOTS }, (_, slot) => slotView(run, slot)),
    resonance: resonanceLines(run, build),
    generation: generationLines(run, build),
    rerollPrice: rerollPrice(run.wave, shop.rerolls),
    canReroll: reroll(run) !== null,
  }
}

function offerView(run: Run, offer: Offer, index: number): OfferView {
  const canBuy = buy(run, index) !== null
  const state = {
    price: offer.price,
    locked: offer.locked,
    canLock: toggleLock(run, index) !== null,
    canBuy,
    buyLabel: canBuy ? 'Mua' : refusal(run, offer),
  }
  if (offer.kind === 'item') {
    const item = itemById(offer.id)
    return { ...state, name: item.name, kind: 'Trang bị', description: modifierText(item.modifiers), sect: null }
  }
  const skill = skillById(offer.id)
  const kind = `${sectById(skill.sect).name} · cấp ${offer.level}`
  return { ...state, name: skill.name, kind, description: skill.description, sect: skill.sect }
}

function refusal(run: Run, offer: Offer): string {
  if (offer.sold) return 'Đã bán'
  return run.coins < offer.price ? 'Thiếu bạc' : 'Đầy ô'
}

function slotView(run: Run, slot: number): SlotView | null {
  const owned: OwnedSkill | undefined = run.skills[slot]
  if (!owned) return null
  const skill = skillById(owned.skillId)
  const partner = run.skills.findIndex((_, other) => merge(run, slot, other) !== null)
  return {
    name: skill.name,
    kind: `${shortSectName(skill.sect)} · cấp ${owned.level}`,
    sect: skill.sect,
    sellPrice: sell(run, slot) ? sellPrice(owned) : null,
    mergeWith: partner < 0 ? null : partner,
  }
}

function shortSectName(sect: SectId): string {
  return sectById(sect).name.split(' ').slice(0, 2).join(' ')
}

function resonanceLines(run: Run, build: Build): string[] {
  if (run.mode === 'loanVo') return ['Loạn Võ không có cộng hưởng']
  const sects = run.skills.map((skill) => skillById(skill.skillId).sect)
  return [...new Set(sects)].map((sect) => {
    const count = sects.filter((other) => other === sect).length
    const goal = RESONANCE_TIERS.find((tier) => count < tier.count) ?? RESONANCE_TIERS.at(-1)!
    const bonus = build.resonance[sect]
    return `${sectById(sect).name} ${count}/${goal.count} · ${bonus ? percent(bonus) : 'chưa có'}`
  })
}

function generationLines(run: Run, build: Build): string[] {
  if (run.mode === 'chinhTong') return ['Chính Tông không có tương sinh']
  const carried = new Set(run.skills.map((skill) => elementOfSect(skillById(skill.skillId).sect)))
  const pairs = GENERATION_CYCLE.flatMap((from) => {
    const to = GENERATION_CYCLE.find((candidate) => generates(from, candidate))!
    return carried.has(from) && carried.has(to) ? [`${ELEMENT_NAMES[from]} sinh ${ELEMENT_NAMES[to]}`] : []
  })
  return [...pairs, `Tổng ${percent(build.generation)} sát thương`]
}

const GENERATION_CYCLE: readonly Element[] = ['tho', 'kim', 'thuy', 'moc', 'hoa']

const percent = (ratio: number) => `+${Math.round(ratio * 100)}%`

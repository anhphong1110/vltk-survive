import { ITEMS } from '../data/items'
import { SKILLS, skillById } from '../data/skills'
import type { ModeId, SectId, SkillDef } from '../data/types'
import type { OwnedSkill } from './build'
import type { Rng } from './rng'

export interface Offer {
  kind: 'skill' | 'item'
  id: string
  level: OwnedSkill['level']
  price: number
  locked: boolean
  sold: boolean
}

export interface ShopState {
  offers: Offer[]
  rerolls: number
}

export interface ShopContext {
  mode: ModeId
  sect: SectId
  wave: number
  luck: number
}

const OFFER_COUNT = 4
const SKILL_CHANCE = 0.6
const OWN_SECT_CHANCE = 0.5
const UPGRADE_CHANCE_PER_WAVE = 0.02
const UPGRADE_CHANCE_PER_LUCK = 0.005
const MAX_UPGRADE_CHANCE = 0.35
const LEVEL_3_SHARE = 0.25
const LEVEL_3_FIRST_WAVE = 8

export function openShop(prev: ShopState | null, ctx: ShopContext, rng: Rng): ShopState {
  const offers = Array.from({ length: OFFER_COUNT }, (_, slot) => {
    const previous = prev?.offers[slot]
    return previous?.locked && !previous.sold ? { ...previous } : drawOffer(ctx, rng)
  })
  return { offers, rerolls: 0 }
}

export function rerollPrice(wave: number, rerolls: number): number {
  return 2 + Math.floor(wave / 2) + rerolls * 2
}

export function sellPrice(skill: OwnedSkill): number {
  return Math.floor(skillPrice(skillById(skill.skillId), skill.level) / 2)
}

function skillPrice(skill: SkillDef, level: OwnedSkill['level']): number {
  return skill.price * 2 ** (level - 1)
}

function drawOffer(ctx: ShopContext, rng: Rng): Offer {
  return rng.next() < SKILL_CHANCE ? drawSkillOffer(ctx, rng) : drawItemOffer(rng)
}

function drawSkillOffer(ctx: ShopContext, rng: Rng): Offer {
  const skill = rng.pick(skillPool(ctx, rng))
  const level = drawLevel(ctx, rng)
  return { kind: 'skill', id: skill.id, level, price: skillPrice(skill, level), locked: false, sold: false }
}

function drawItemOffer(rng: Rng): Offer {
  const item = rng.pick(ITEMS)
  return { kind: 'item', id: item.id, level: 1, price: item.price, locked: false, sold: false }
}

function skillPool({ mode, sect }: ShopContext, rng: Rng): readonly SkillDef[] {
  if (mode === 'loanVo') return SKILLS
  const fromOwnSect = mode === 'chinhTong' || rng.next() < OWN_SECT_CHANCE
  return SKILLS.filter((skill) => (skill.sect === sect) === fromOwnSect)
}

function drawLevel({ wave, luck }: ShopContext, rng: Rng): OwnedSkill['level'] {
  const chance = Math.min(
    MAX_UPGRADE_CHANCE,
    UPGRADE_CHANCE_PER_WAVE * (wave - 1) + UPGRADE_CHANCE_PER_LUCK * luck,
  )
  const roll = rng.next()
  if (roll < chance * LEVEL_3_SHARE && wave >= LEVEL_3_FIRST_WAVE) return 3
  return roll < chance ? 2 : 1
}

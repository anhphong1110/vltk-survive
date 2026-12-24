import { characterById } from '../data/characters'
import type { ModeId } from '../data/types'
import { FINAL_WAVE } from '../data/waves'
import { computeBuild, type OwnedSkill } from '../rules/build'
import { addSkill, mergeAt } from '../rules/loadout'
import { createRng } from '../rules/rng'
import { openShop, rerollPrice, sellPrice, type Offer, type ShopState } from '../rules/shop'
import { createWorld, type World } from './world'

export interface Run {
  mode: ModeId
  characterId: string
  seed: number
  wave: number
  coins: number
  skills: OwnedSkill[]
  items: string[]
  shop: ShopState | null
  phase: 'battle' | 'shop' | 'won' | 'lost'
}

export { FINAL_WAVE }

export function startRun(characterId: string, mode: ModeId, seed: number): Run {
  const skills: OwnedSkill[] = [{ skillId: characterById(characterId).starter, level: 1 }]
  return { mode, characterId, seed, wave: 1, coins: 0, skills, items: [], shop: null, phase: 'battle' }
}

export function createBattle(run: Run): World {
  const character = characterById(run.characterId)
  const build = computeBuild(character, run.mode, run.skills, run.items)
  return createWorld({ character, build, skills: run.skills, wave: run.wave, seed: deriveSeed(run.seed, run.wave, 0) })
}

export function finishWave(run: Run, world: World): Run {
  if (run.phase !== 'battle' || world.status === 'fighting') return run
  const paid = { ...run, coins: run.coins + world.collected }
  if (world.status === 'dead') return { ...paid, phase: 'lost' }
  if (run.wave >= FINAL_WAVE) return { ...paid, phase: 'won' }
  return { ...paid, phase: 'shop', shop: drawShop(paid, 0) }
}

export function buy(run: Run, offerIndex: number): Run | null {
  const offer = openOffer(run, offerIndex)
  if (!offer || run.coins < offer.price) return null
  const gained = gain(run, offer)
  if (!gained) return null
  return withOffer({ ...gained, coins: run.coins - offer.price }, offerIndex, { ...offer, sold: true, locked: false })
}

export function sell(run: Run, slot: number): Run | null {
  const skill = run.skills[slot]
  if (run.phase !== 'shop' || !skill || run.skills.length <= 1) return null
  return { ...run, coins: run.coins + sellPrice(skill), skills: run.skills.toSpliced(slot, 1) }
}

export function merge(run: Run, a: number, b: number): Run | null {
  if (run.phase !== 'shop') return null
  const skills = mergeAt(run.skills, a, b)
  return skills && { ...run, skills }
}

export function toggleLock(run: Run, offerIndex: number): Run | null {
  const offer = openOffer(run, offerIndex)
  return offer && withOffer(run, offerIndex, { ...offer, locked: !offer.locked })
}

export function reroll(run: Run): Run | null {
  if (run.phase !== 'shop' || !run.shop) return null
  const { rerolls } = run.shop
  const price = rerollPrice(run.wave, rerolls)
  if (run.coins < price || run.shop.offers.every((offer) => offer.locked && !offer.sold)) return null
  const shop = { ...drawShop(run, rerolls + 1), rerolls: rerolls + 1 }
  return { ...run, coins: run.coins - price, shop }
}

export function nextWave(run: Run): Run {
  return run.phase === 'shop' ? { ...run, wave: run.wave + 1, phase: 'battle' } : run
}

function drawShop(run: Run, draw: number): ShopState {
  const character = characterById(run.characterId)
  const { luck } = computeBuild(character, run.mode, run.skills, run.items).stats
  const context = { mode: run.mode, sect: character.sect, wave: run.wave, luck }
  return openShop(run.shop, context, createRng(deriveSeed(run.seed, run.wave, draw + 1)))
}

function deriveSeed(seed: number, wave: number, stream: number): number {
  return [wave, stream].reduce(
    (mixed, part) => createRng(mixed ^ Math.imul(part + 1, 0x9e3779b9)).int(2 ** 32),
    seed,
  )
}

function openOffer(run: Run, offerIndex: number): Offer | null {
  const offer = run.phase === 'shop' ? run.shop?.offers[offerIndex] : undefined
  return offer && !offer.sold ? offer : null
}

function withOffer(run: Run, offerIndex: number, offer: Offer): Run {
  const shop = run.shop!
  return { ...run, shop: { ...shop, offers: shop.offers.with(offerIndex, offer) } }
}

function gain(run: Run, offer: Offer): Run | null {
  if (offer.kind === 'item') return { ...run, items: [...run.items, offer.id] }
  const skills = addSkill(run.skills, { skillId: offer.id, level: offer.level })
  return skills && { ...run, skills }
}

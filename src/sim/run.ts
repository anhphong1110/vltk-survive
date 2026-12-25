import type { BuffId } from '../data/buffs'
import type { ModeId, RelicId } from '../data/types'
import { STAGE } from '../data/stage'
import { gearById } from '../data/gear'
import { FINAL_WAVE } from '../data/waves'
import { refundFor, type Worn } from '../rules/gear'
import { createRng } from '../rules/rng'
import { openShop, rerollPrice, type Offer, type ShopState } from '../rules/shop'
import { buffsOf, type Learned } from '../rules/tree'
import type { BuffChoice, BuffLoadout } from '../rules/buffs'
import { loadoutOf } from './loadout'
import { bossRelic, createWorld, type World } from './world'

export type Bindings = [BuffId | null, BuffId | null]

export interface LearnSnapshot {
  learned: Learned
  exp: number
  bindings: Bindings
}

export interface Run {
  mode: ModeId
  characterId: string
  seed: number
  wave: number
  gold: number
  exp: number
  learned: Learned
  bindings: Bindings
  worn: Worn
  relics: RelicId[]
  carriedRelic: RelicId | null
  shop: ShopState | null
  phase: 'battle' | 'rest' | 'won' | 'lost' | 'stageEnd'
  undo: LearnSnapshot[]
  training: boolean
}

export { FINAL_WAVE }

export function startRun(characterId: string, mode: ModeId, seed: number, relic: RelicId | null = null): Run {
  return {
    mode,
    characterId,
    seed,
    wave: 1,
    gold: 0,
    exp: 0,
    learned: {},
    bindings: [null, null],
    worn: {},
    relics: relic ? [relic] : [],
    carriedRelic: relic,
    shop: null,
    phase: 'battle',
    undo: [],
    training: false,
  }
}

export function createBattle(run: Run): World {
  const { character, tree, skills, build } = loadoutOf(run)
  const buffs = buffsOf(tree, run.learned)
  const bound = (id: BuffId | null): BuffChoice | null => buffs.find((buff) => buff.id === id) ?? null
  const [left, right] = run.bindings
  const loadout: BuffLoadout = [bound(left), bound(right)]
  const seed = deriveSeed(run.seed, run.wave, 0)
  return createWorld({ character, build, skills, wave: run.wave, seed, buffs: loadout, relics: run.relics })
}

export function finishWave(run: Run, world: World): Run {
  if (run.phase !== 'battle' || world.status === 'fighting') return run
  const paid = { ...run, gold: run.gold + world.collected, exp: run.exp + world.expGained }
  if (world.status === 'dead') return { ...paid, phase: 'lost' }
  const won = bossRelic(world)
  if (won && !won.carried) paid.relics = [...run.relics, won.relic.id]
  if (run.wave >= FINAL_WAVE) return { ...paid, phase: 'won' }
  if (run.wave === STAGE.lastWave) return { ...paid, phase: 'stageEnd' }
  return { ...paid, phase: 'rest', shop: drawShop(paid, 0), undo: [] }
}

export function buy(run: Run, offerIndex: number): Run | null {
  const offer = openOffer(run, offerIndex)
  if (!offer) return null
  const { slot } = gearById(offer.gearId)
  const gold = run.gold + refundFor(run.worn, slot) - offer.price
  if (gold < 0) return null
  const worn = { ...run.worn, [slot]: offer.gearId }
  return withOffer({ ...run, gold, worn }, offerIndex, { ...offer, sold: true, locked: false })
}

export function toggleLock(run: Run, offerIndex: number): Run | null {
  const offer = openOffer(run, offerIndex)
  return offer && withOffer(run, offerIndex, { ...offer, locked: !offer.locked })
}

export function reroll(run: Run): Run | null {
  if (run.phase !== 'rest' || !run.shop) return null
  const { rerolls } = run.shop
  const price = rerollPrice(run.wave, rerolls)
  if (run.gold < price || run.shop.offers.every((offer) => offer.locked && !offer.sold)) return null
  const shop = { ...drawShop(run, rerolls + 1), rerolls: rerolls + 1 }
  return { ...run, gold: run.gold - price, shop }
}

export function nextWave(run: Run): Run {
  return run.phase === 'rest' ? { ...run, wave: run.wave + 1, phase: 'battle', undo: [] } : run
}

function drawShop(run: Run, draw: number): ShopState {
  const { luck } = loadoutOf(run).build.stats
  const context = { wave: run.wave, luck, worn: run.worn }
  return openShop(run.shop, context, createRng(deriveSeed(run.seed, run.wave, draw + 1)))
}

function deriveSeed(seed: number, wave: number, stream: number): number {
  return [wave, stream].reduce(
    (mixed, part) => createRng(mixed ^ Math.imul(part + 1, 0x9e3779b9)).int(2 ** 32),
    seed,
  )
}

function openOffer(run: Run, offerIndex: number): Offer | null {
  const offer = run.phase === 'rest' ? run.shop?.offers[offerIndex] : undefined
  return offer && !offer.sold ? offer : null
}

function withOffer(run: Run, offerIndex: number, offer: Offer): Run {
  const shop = run.shop!
  return { ...run, shop: { ...shop, offers: shop.offers.with(offerIndex, offer) } }
}

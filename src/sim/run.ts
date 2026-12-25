import type { BuffId } from '../data/buffs'
import type { ModeId, RelicId } from '../data/types'
import type { Variants } from '../data/variants'
import { STAGE } from '../data/stage'
import { gearById } from '../data/gear'
import { FINAL_WAVE } from '../data/waves'
import { MANUAL_WAVES, type ManualId } from '../data/manuals'
import { refundFor, type Worn } from '../rules/gear'
import { isEligible, offerManuals } from '../rules/manuals'
import { createRng } from '../rules/rng'
import { openShop, rerollPrice, type Offer, type ShopState } from '../rules/shop'
import { buffsOf, treeCost, type Learned } from '../rules/tree'
import { boundBuffs, loadoutOf } from './loadout'
import { bossRelic, createWorld, type World } from './world'

export type Bindings = [BuffId | null, BuffId | null]

export interface LearnSnapshot {
  learned: Learned
  variants: Variants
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
  variants: Variants
  bindings: Bindings
  worn: Worn
  relics: RelicId[]
  manuals: ManualId[]
  manualOffer: ManualId[]
  shop: ShopState | null
  phase: 'battle' | 'rest' | 'won' | 'lost' | 'stageEnd'
  undo: LearnSnapshot[]
  training: boolean
}

export { FINAL_WAVE }

const MANUAL_STREAM = -2

export function startRun(characterId: string, mode: ModeId, seed: number): Run {
  return {
    mode,
    characterId,
    seed,
    wave: 1,
    gold: 0,
    exp: 0,
    learned: {},
    variants: {},
    bindings: [null, null],
    worn: {},
    relics: [],
    manuals: [],
    manualOffer: [],
    shop: null,
    phase: 'battle',
    undo: [],
    training: false,
  }
}

export function startTraining(characterId: string, seed: number): Run {
  const run = startRun(characterId, 'chinhTong', seed)
  return { ...run, exp: treeCost(loadoutOf(run).tree), training: true }
}

export function createBattle(run: Run): World {
  const { character, tree, skills, build } = loadoutOf(run)
  const { wave, relics, training } = run
  const seed = deriveSeed(run.seed, wave, 0)
  return createWorld({ character, build, skills, wave, seed, buffs: boundBuffs(run, tree), relics, training })
}

export function finishWave(run: Run, world: World): Run {
  if (run.phase !== 'battle' || world.status === 'fighting') return run
  const paid = { ...run, gold: run.gold + world.collected, exp: run.exp + world.expGained }
  if (world.status === 'dead') return { ...paid, phase: 'lost' }
  const relic = bossRelic(world)
  if (relic) paid.relics = [...run.relics, relic.id]
  if (run.wave >= FINAL_WAVE) return { ...paid, phase: 'won' }
  if (run.wave === STAGE.lastWave) return { ...paid, phase: 'stageEnd' }
  const manualOffer = MANUAL_WAVES.includes(run.wave) ? drawManuals(paid) : []
  return { ...paid, phase: 'rest', shop: drawShop(paid, 0), undo: [], manualOffer }
}

export function drawManuals(run: Run): ManualId[] {
  const rng = createRng(deriveSeed(run.seed, run.wave, MANUAL_STREAM))
  const { skills, hasBuff } = manualNeeds(run)
  return offerManuals(skills, hasBuff, run.manuals, rng)
}

export function chooseManual(run: Run, id: ManualId): Run | null {
  if (run.phase !== 'rest' || !run.manualOffer.includes(id)) return null
  const { skills, hasBuff } = manualNeeds(run)
  if (!isEligible(id, skills, hasBuff)) return null
  return { ...run, manuals: [...run.manuals, id], manualOffer: [] }
}

function manualNeeds(run: Run) {
  const { tree, skills } = loadoutOf(run)
  return { skills, hasBuff: buffsOf(tree, run.learned).length > 0 }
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
  if (run.phase !== 'rest' || run.manualOffer.length > 0) return run
  return { ...run, wave: run.wave + 1, phase: 'battle', undo: [] }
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

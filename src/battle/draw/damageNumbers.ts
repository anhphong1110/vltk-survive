import { HERO_HEIGHT_SU } from '../../art/figures/hero.ts'
import { foeArt } from '../../art/manifest.ts'
import type { SimEvent } from '../../contracts/simEvents.ts'
import type { WorldSnapshot } from '../../contracts/snapshot.ts'
import type { MotionSettings } from '../../shell/battleRenderer.ts'
import { toStage } from '../../shell/groundProjection.ts'
import { foeHeightSu } from './foes.ts'

export interface FloatingNumber {
  text: string
  color: string
  x: number
  y: number
  alpha: number
  scale: number
}

export type NumberSettings = Pick<MotionSettings, 'graphicsQuality' | 'reducedMotion'>

export interface DamageNumbers {
  add(event: SimEvent, world: Readonly<WorldSnapshot>, nowMs: number): void
  at(nowMs: number, settings?: NumberSettings): readonly FloatingNumber[]
  clear(): void
}

export const MAX_NUMBERS = 40
const LIFE_MS = 500
const RISE_SU = 30
const HEAD_GAP_SU = 14
const CRITICAL_SCALE = 1.4
const ORDINARY_FOE_HEIGHT_SU = foeArt('enemy:cuocPhi', 'tho').heightSu

const Rank = { foe: 0, critical: 1, hero: 2 } as const
type Rank = (typeof Rank)[keyof typeof Rank]

const WHITE = '#ffffff'
const CRITICAL_GOLD = '#ffe14d'
const WOUND_RED = '#ff5a50'
const HEAL_GREEN = '#7dff8a'
const BLOCKED = 'Đỡ'

type EnemyDamaged = Extract<SimEvent, { type: 'enemyDamaged' }>
type HeroDamaged = Extract<SimEvent, { type: 'heroDamaged' }>

interface Entry {
  readonly view: FloatingNumber
  readonly born: number
  readonly top: number
  rank: Rank
}

interface Strike {
  total: number
  critical: boolean
  entry: Entry | null
}

const headOf = (x: number, z: number, heightSu: number) => {
  const feet = toStage(x, z)
  return { x: feet.x, y: feet.y - heightSu - HEAD_GAP_SU }
}

function foeHeightOf(world: Readonly<WorldSnapshot>, uid: number): number {
  const { enemies } = world
  for (let slot = 0; slot < enemies.count; slot++) {
    if (enemies.uid[slot] === uid) return foeHeightSu(world, slot)
  }
  return ORDINARY_FOE_HEIGHT_SU
}

export function createDamageNumbers(): DamageNumbers {
  const entries: Entry[] = []
  const shown: FloatingNumber[] = []
  const strikes = new Map<number, Strike>()
  let strikeTick = -1
  let gatheredHeal = 0

  const prune = (nowMs: number): void => {
    while (entries.length > 0 && nowMs - entries[0]!.born >= LIFE_MS) entries.shift()
  }

  const makeRoom = (rank: Rank, nowMs: number): boolean => {
    prune(nowMs)
    if (entries.length < MAX_NUMBERS) return true
    if (rank === Rank.foe) return false
    const weakest = entries.reduce((found, entry) => (entry.rank < found.rank ? entry : found))
    if (weakest.rank > rank) return false
    entries.splice(entries.indexOf(weakest), 1)
    return true
  }

  const push = (
    rank: Rank,
    text: string,
    color: string,
    at: { x: number; y: number },
    nowMs: number,
  ): Entry | null => {
    if (!makeRoom(rank, nowMs)) return null
    const scale = rank === Rank.critical ? CRITICAL_SCALE : 1
    const view = { text, color, x: at.x, y: at.y, alpha: 1, scale }
    const entry = { view, born: nowMs, top: at.y, rank }
    entries.push(entry)
    return entry
  }

  const strikeOn = (uid: number, tick: number): Strike => {
    if (tick !== strikeTick) {
      strikes.clear()
      strikeTick = tick
    }
    let strike = strikes.get(uid)
    if (strike === undefined) {
      strike = { total: 0, critical: false, entry: null }
      strikes.set(uid, strike)
    }
    return strike
  }

  const struck = (event: EnemyDamaged, world: Readonly<WorldSnapshot>, nowMs: number): void => {
    const strike = strikeOn(event.enemyUid, world.tick)
    strike.total += event.amount
    strike.critical ||= event.critical
    const dealt = Math.round(strike.total)
    if (dealt < 1) return
    const rank = strike.critical ? Rank.critical : Rank.foe
    const color = strike.critical ? CRITICAL_GOLD : WHITE
    if (strike.entry === null || !entries.includes(strike.entry)) {
      const at = headOf(event.x, event.z, foeHeightOf(world, event.enemyUid))
      strike.entry = push(rank, String(dealt), color, at, nowMs)
      return
    }
    strike.entry.rank = rank
    Object.assign(strike.entry.view, { text: String(dealt), color, scale: strike.critical ? CRITICAL_SCALE : 1 })
  }

  const pushOnHero = (text: string, color: string, world: Readonly<WorldSnapshot>, nowMs: number): void => {
    push(Rank.hero, text, color, headOf(world.hero.x, world.hero.z, HERO_HEIGHT_SU), nowMs)
  }

  const wounded = (event: HeroDamaged, world: Readonly<WorldSnapshot>, nowMs: number): void => {
    const lost = Math.round(event.amount)
    if (lost >= 1) pushOnHero(`-${lost}`, WOUND_RED, world, nowMs)
    else if (event.amount <= 0 && event.absorbedByShield > 0) pushOnHero(BLOCKED, WHITE, world, nowMs)
  }

  const healed = (amount: number, world: Readonly<WorldSnapshot>, nowMs: number): void => {
    gatheredHeal += amount
    if (gatheredHeal < 1) return
    const shown = Math.round(gatheredHeal)
    pushOnHero(`+${shown}`, HEAL_GREEN, world, nowMs)
    gatheredHeal -= shown
  }

  return {
    add(event, world, nowMs) {
      if (event.type === 'enemyDamaged') struck(event, world, nowMs)
      else if (event.type === 'heroDamaged') wounded(event, world, nowMs)
      else if (event.type === 'heroHealed') healed(event.amount, world, nowMs)
    },
    at(nowMs, settings) {
      prune(nowMs)
      shown.length = 0
      for (const { view, born, top, rank } of entries) {
        if (rank === Rank.foe && settings?.graphicsQuality === 'low') continue
        const age = Math.max(0, nowMs - born) / LIFE_MS
        view.y = settings?.reducedMotion ? top : top - RISE_SU * age
        view.alpha = Math.min(1, 2 * (1 - age))
        shown.push(view)
      }
      return shown
    },
    clear() {
      entries.length = 0
      strikes.clear()
      strikeTick = -1
      gatheredHeal = 0
    },
  }
}

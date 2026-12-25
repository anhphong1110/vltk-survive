import { elementOfSect } from '../data/sects'
import { skillById } from '../data/skills'
import type { Element } from '../data/types'
import type { Build, OwnedSkill } from './build'
import { overcomes } from './elements'
import type { Rng } from './rng'

export interface HitContext {
  distance: number
  targetElement: Element
  targetSlowed: boolean
  damageBonus?: number
}

export const COUNTER_MULTIPLIER = 1.25
const CRIT_MULTIPLIER = 2
const ARMOR_HALVING_POINT = 20
const LONG_SHOT_MAX_BONUS = 0.5
const LONG_SHOT_FULL_DISTANCE = 300
const COLD_STRIKE_CRIT = 0.25

export function hitDamage(
  skill: OwnedSkill,
  build: Build,
  ctx: HitContext,
  rng: Rng,
): { amount: number; crit: boolean } {
  const { sect, levels } = skillById(skill.skillId)
  const percent = build.stats.damage + (ctx.damageBonus ?? 0)
  const additive = percent / 100 + (build.resonance[sect] ?? 0) + build.generation + longShotBonus(build, ctx.distance)
  const counter = overcomes(elementOfSect(sect), ctx.targetElement) ? COUNTER_MULTIPLIER : 1
  const crit = rng.next() < critChance(build, ctx)
  const amount = levels[skill.level - 1].damage * additive * counter * (crit ? CRIT_MULTIPLIER : 1)
  return { amount, crit }
}

export function damageTaken(raw: number, armor: number, guardPercent = 0): number {
  const armoured = (raw * ARMOR_HALVING_POINT) / (ARMOR_HALVING_POINT + armor)
  return Math.max(1, (armoured * (100 - guardPercent)) / 100)
}

function longShotBonus(build: Build, distance: number): number {
  if (build.neigong !== 'xaKich') return 0
  return LONG_SHOT_MAX_BONUS * Math.min(distance / LONG_SHOT_FULL_DISTANCE, 1)
}

function critChance(build: Build, ctx: HitContext): number {
  const coldStrike = build.neigong === 'hanKich' && ctx.targetSlowed
  return build.stats.crit + (coldStrike ? COLD_STRIKE_CRIT : 0)
}

import { gearById } from '../data/gear'
import type { ManualId } from '../data/manuals'
import type { PerkId } from '../data/perks'
import { elementOfSect } from '../data/sects'
import { skillById } from '../data/skills'
import type { BaseStats, CharacterDef, ModeId, NeigongId, SectId, Stats } from '../data/types'
import type { VariantId } from '../data/variants'
import { generates } from './elements'
import type { SkillRank } from './form'
import { evaluateGear, type GearBonuses } from './gearSets'

export interface OwnedSkill {
  skillId: string
  level: SkillRank
  variant?: VariantId
}

export interface Build {
  stats: Stats
  resonance: Partial<Record<SectId, number>>
  generation: number
  neigong: NeigongId | null
  perks: Partial<Record<PerkId, number>>
  manuals: readonly ManualId[]
  gear: GearBonuses
}

export const RESONANCE_TIERS = [
  { ranks: 10, bonus: 0.1 },
  { ranks: 20, bonus: 0.25 },
  { ranks: 30, bonus: 0.5 },
] as const

const MIN_DASH_COOLDOWN = 1
const GENERATION_PERCENT_PER_PAIR = 8

export function computeBuild(
  character: CharacterDef,
  mode: ModeId,
  skills: OwnedSkill[],
  gearIds: string[],
  perks: Build['perks'] = {},
  manuals: Build['manuals'] = [],
): Build {
  const sects = skills.map((skill) => skillById(skill.skillId).sect)
  const gear = evaluateGear(Object.fromEntries(gearIds.map((id) => [gearById(id).slot, id])))
  return {
    gear,
    stats: computeStats(character.base, gearIds, gear.stats),
    resonance: mode === 'loanVo' ? {} : computeResonance(skills),
    generation: mode === 'chinhTong' ? 0 : computeGeneration(sects),
    neigong: mode === 'loanVo' ? null : character.neigong,
    perks,
    manuals,
  }
}

function computeStats(base: BaseStats, gearIds: string[], bonus: Partial<Stats>): Stats {
  const stats: Stats = { ...base, damage: 100, crit: 0.05, leech: 0, dashCooldown: 3, luck: 0 }
  for (const modifiers of [...gearIds.map((id) => gearById(id).modifiers), bonus]) {
    for (const [key, value] of Object.entries(modifiers)) {
      stats[key as keyof Stats] += value
    }
  }
  stats.dashCooldown = Math.max(MIN_DASH_COOLDOWN, stats.dashCooldown)
  return stats
}

export function sectRanks(skills: OwnedSkill[]): Map<SectId, number> {
  const ranks = new Map<SectId, number>()
  for (const { skillId, level } of skills) {
    const { sect } = skillById(skillId)
    ranks.set(sect, (ranks.get(sect) ?? 0) + level)
  }
  return ranks
}

function computeResonance(skills: OwnedSkill[]): Build['resonance'] {
  const resonance: Build['resonance'] = {}
  for (const [sect, ranks] of sectRanks(skills)) {
    const bonus = resonanceBonus(ranks)
    if (bonus > 0) resonance[sect] = bonus
  }
  return resonance
}

function resonanceBonus(ranks: number): number {
  return RESONANCE_TIERS.findLast((tier) => ranks >= tier.ranks)?.bonus ?? 0
}

function computeGeneration(sects: SectId[]): number {
  const carried = [...new Set(sects.map(elementOfSect))]
  const pairs = carried.filter((element) => carried.some((other) => generates(element, other)))
  return (pairs.length * GENERATION_PERCENT_PER_PAIR) / 100
}

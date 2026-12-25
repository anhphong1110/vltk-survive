import { itemById } from '../data/items'
import type { PerkId } from '../data/perks'
import { elementOfSect } from '../data/sects'
import { skillById } from '../data/skills'
import type { BaseStats, CharacterDef, ModeId, NeigongId, SectId, Stats } from '../data/types'
import { generates } from './elements'
import type { SkillRank } from './form'

export interface OwnedSkill {
  skillId: string
  level: SkillRank
}

export interface Build {
  stats: Stats
  resonance: Partial<Record<SectId, number>>
  generation: number
  neigong: NeigongId | null
  perks: Partial<Record<PerkId, number>>
}

export const RESONANCE_TIERS = [
  { count: 2, bonus: 0.1 },
  { count: 4, bonus: 0.25 },
  { count: 6, bonus: 0.5 },
] as const

const MIN_DASH_COOLDOWN = 1
const GENERATION_PERCENT_PER_PAIR = 8

export function computeBuild(
  character: CharacterDef,
  mode: ModeId,
  skills: OwnedSkill[],
  itemIds: string[],
  perks: Build['perks'] = {},
): Build {
  const sects = skills.map((skill) => skillById(skill.skillId).sect)
  return {
    stats: computeStats(character.base, itemIds),
    resonance: mode === 'loanVo' ? {} : computeResonance(sects),
    generation: mode === 'chinhTong' ? 0 : computeGeneration(sects),
    neigong: mode === 'loanVo' ? null : character.neigong,
    perks,
  }
}

function computeStats(base: BaseStats, itemIds: string[]): Stats {
  const stats: Stats = { ...base, damage: 100, crit: 0.05, leech: 0, dashCooldown: 3, luck: 0 }
  for (const itemId of itemIds) {
    for (const [key, value] of Object.entries(itemById(itemId).modifiers)) {
      stats[key as keyof Stats] += value
    }
  }
  stats.dashCooldown = Math.max(MIN_DASH_COOLDOWN, stats.dashCooldown)
  return stats
}

function computeResonance(sects: SectId[]): Build['resonance'] {
  const resonance: Build['resonance'] = {}
  for (const sect of new Set(sects)) {
    const bonus = resonanceBonus(sects.filter((other) => other === sect).length)
    if (bonus > 0) resonance[sect] = bonus
  }
  return resonance
}

function resonanceBonus(count: number): number {
  return RESONANCE_TIERS.findLast((tier) => count >= tier.count)?.bonus ?? 0
}

function computeGeneration(sects: SectId[]): number {
  const carried = [...new Set(sects.map(elementOfSect))]
  const pairs = carried.filter((element) => carried.some((other) => generates(element, other)))
  return (pairs.length * GENERATION_PERCENT_PER_PAIR) / 100
}

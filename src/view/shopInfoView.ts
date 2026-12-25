import { manualById } from '../data/manuals'
import { relicById } from '../data/relics'
import { ELEMENT_NAMES, sectById } from '../data/sects'
import { ELEMENTS, type RelicId, type Stats } from '../data/types'
import { RESONANCE_TIERS, sectRanks, type Build, type OwnedSkill } from '../rules/build'
import { COUNTER_MULTIPLIER } from '../rules/damage'
import { overcomes } from '../rules/elements'
import { loadoutOf } from '../sim/loadout'
import type { Run } from '../sim/run'
import { activeSets, type ActiveSet } from './gearText'
import { formatNumber } from './statText'

export interface ShopInfoView {
  stats: string[]
  relics: { id: RelicId; name: string; description: string }[]
  manuals: { name: string; effect: string }[]
  resonance: string[]
  sets: ActiveSet[]
  counter: string[]
}

export function shopInfoView(run: Run): ShopInfoView {
  const { skills, build } = loadoutOf(run)
  return {
    stats: statLines(build.stats),
    relics: run.relics.map((id) => {
      const { name, description } = relicById(id)
      return { id, name, description }
    }),
    manuals: run.manuals.map((id) => {
      const { name, effect } = manualById(id)
      return { name, effect }
    }),
    resonance: resonanceLines(run, skills, build),
    sets: activeSets(run.worn),
    counter: counterLines(),
  }
}

function statLines(stats: Stats): string[] {
  return [
    `Máu ${formatNumber(stats.hp)}`,
    `Giáp ${formatNumber(stats.armor)}`,
    `Sát thương ${formatNumber(stats.damage)}%`,
    `Tốc đánh ${formatNumber(stats.attackSpeed)}%`,
    `Tầm đánh ${formatNumber(stats.range)}%`,
    `Tốc chạy ${formatNumber(stats.speed)}`,
    `Chí mạng ${formatNumber(stats.crit * 100)}%`,
    `Hút máu ${formatNumber(stats.leech * 100)}%`,
    `Hồi khinh công ${formatNumber(stats.dashCooldown)} giây`,
    `May mắn ${formatNumber(stats.luck)}`,
  ]
}

function resonanceLines(run: Run, skills: OwnedSkill[], build: Build): string[] {
  if (run.mode === 'loanVo') return ['Loạn Võ không có cộng hưởng']
  return [...sectRanks(skills)].map(([sect, ranks]) => {
    const goal = RESONANCE_TIERS.find((tier) => ranks < tier.ranks)
    const bonus = build.resonance[sect]
    const progress = goal ? `${ranks}/${goal.ranks}` : '· tối đa'
    return `${sectById(sect).name} ${progress} · ${bonus ? `+${Math.round(bonus * 100)}%` : 'chưa có'}`
  })
}

function counterLines(): string[] {
  const bonus = Math.round((COUNTER_MULTIPLIER - 1) * 100)
  const pairs = ELEMENTS.map((_, step) => elementAfter(step)).map(
    (element, step) => `${ELEMENT_NAMES[element]} khắc ${ELEMENT_NAMES[elementAfter(step + 1)]}`,
  )
  return [`Chiêu đánh quái thuộc hành bị khắc gây +${bonus}% sát thương.`, pairs.join(' · ')]
}

function elementAfter(steps: number) {
  let element = ELEMENTS[0]
  for (let step = 0; step < steps; step += 1) element = ELEMENTS.find((other) => overcomes(element, other))!
  return element
}

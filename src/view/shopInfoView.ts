import { characterById } from '../data/characters'
import { itemById } from '../data/items'
import { ELEMENT_NAMES } from '../data/sects'
import { skillById } from '../data/skills'
import { COOLDOWN_SCALE } from '../data/skills/levels'
import { ELEMENTS, type Level3Effect, type SkillDef, type SkillLevel, type Stats } from '../data/types'
import { computeBuild } from '../rules/build'
import { COUNTER_MULTIPLIER } from '../rules/damage'
import { overcomes } from '../rules/elements'
import { FORM_RANKS } from '../rules/form'
import { BURST_SCALE } from '../sim/blasts'
import type { Run } from '../sim/run'
import { formatNumber } from './statText'

export interface SkillLevelRow {
  name: string
  levels: [string, string, string, string]
}

export interface ShopInfoView {
  stats: string[]
  items: string[]
  counter: string[]
  skills: SkillLevelRow[]
  cooldownNote: string
}

const EFFECT_NAMES: Record<Level3Effect, string> = {
  burn: 'đốt cháy',
  poison: 'gây độc',
  slow: 'làm chậm',
  knockback: 'đẩy lùi',
  leech: 'hút máu',
  pierce: 'xuyên',
}

export function shopInfoView(run: Run): ShopInfoView {
  const { stats } = computeBuild(characterById(run.characterId), run.mode, run.skills, run.items)
  return {
    stats: statLines(stats),
    items: itemLines(run.items),
    counter: counterLines(),
    skills: relevantSkills(run).map(levelRow),
    cooldownNote: cooldownNote(),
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

function itemLines(itemIds: string[]): string[] {
  return [...new Set(itemIds)].map((id) => `${itemById(id).name} ×${itemIds.filter((other) => other === id).length}`)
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

function relevantSkills(run: Run): SkillDef[] {
  const owned = run.skills.map((skill) => skill.skillId)
  const offered = run.shop!.offers.filter((offer) => offer.kind === 'skill' && !offer.sold).map((offer) => offer.id)
  return [...new Set([...owned, ...offered])].map(skillById)
}

function levelRow({ name, levels, level3Effect }: SkillDef): SkillLevelRow {
  const [first, second, third, fourth] = FORM_RANKS.map((rank) => levels[rank - 1])
  return {
    name,
    levels: [
      formatNumber(first.damage),
      `${formatNumber(second.damage)}${growth(first, second)}`,
      `${formatNumber(third.damage)} · ${EFFECT_NAMES[level3Effect]}`,
      `${formatNumber(fourth.damage)} · nổ thêm ${Math.round(BURST_SCALE * 100)}%`,
    ],
  }
}

function growth(before: SkillLevel, after: SkillLevel): string {
  if (after.count !== before.count) return ` · số lượng ${before.count}→${after.count}`
  return after.radius === before.radius ? '' : ` · phạm vi ${before.radius}→${after.radius}`
}

function cooldownNote(): string {
  const cuts = COOLDOWN_SCALE.slice(1).map((scale, index) => `cấp ${FORM_RANKS[index + 1]} −${Math.round((1 - scale) * 100)}%`)
  return `Hồi chiêu so với cấp 1: ${cuts.join(', ')}`
}

import { sceneOfWave, type ZoneSceneId } from '../../src/art/artGroups.ts'
import { ICON_IDS, type IconGroup, type IconRef } from '../../src/art/iconIndex.ts'
import { BOSSES, type HostileKindId } from '../../src/contracts/enemies.ts'
import { GEAR_SETS, LEGENDARY_EFFECTS, type GearSetId, type LegendaryEffectId } from '../../src/contracts/gear.ts'
import { SECTS, type SectId, type SkillId, type SkillVariantId } from '../../src/contracts/skills.ts'
import { WAVE_TABLES_01_30 } from '../../src/data/waves/w11_30.ts'
import { ELITE_AFFIX_SPECS } from '../../src/data/enemies/affixes.ts'
import { EVENT_SPECS } from '../../src/data/events.ts'
import { GEAR_TEMPLATE_SPECS } from '../../src/data/gear/aggregate.ts'
import { GEM_SPECS } from '../../src/data/gear/gems.ts'
import { LEGENDARY_SPECS_BY_ID } from '../../src/data/gear/legendaries.ts'
import { MANUAL_SPECS } from '../../src/data/gear/manuals.ts'
import { POTION_CATALOG } from '../../src/data/gear/potions.ts'
import { RELIC_SPECS } from '../../src/data/gear/relics.ts'
import { GEAR_SET_SPECS } from '../../src/data/gear/sets.ts'
import { ALL_ENEMIES } from '../../src/data/roster.ts'
import { ALL_SKILL_SPECS } from '../../src/data/skills/catalog.ts'
import { sectLeader } from '../../src/view-models/app/sectSelectVm.ts'
import { hostileName, zoneName } from '../../src/view-models/shared/labels.ts'

export type SectionId = 'heroes' | 'foes' | 'effects' | 'zones' | 'icons'

export const SECTION_NAMES: Readonly<Record<SectionId, string>> = {
  heroes: 'Nhân vật',
  foes: 'Quái và trùm',
  effects: 'Hiệu ứng',
  zones: 'Cảnh',
  icons: 'Icon',
}

export interface ReviewItem {
  readonly section: SectionId
  readonly id: string
  readonly name: string
}

export interface HeroItem extends ReviewItem {
  readonly sect: SectId
}

export const HERO_ITEMS: readonly HeroItem[] = SECTS.map((sect) =>
  ({ section: 'heroes', id: `hero:${sect}`, name: sectLeader(sect), sect }))

export interface FoeItem extends ReviewItem {
  readonly kind: HostileKindId
}

export const FOE_ITEMS: readonly FoeItem[] = [...ALL_ENEMIES.map(({ id }) => id as HostileKindId), ...BOSSES]
  .map((kind) => ({ section: 'foes', id: `foe:${kind}`, name: hostileName(kind), kind }))

export type EffectPlay =
  | { readonly kind: 'skill'; readonly skillId: SkillId; readonly variantId: SkillVariantId | null }
  | { readonly kind: 'legendary'; readonly effectId: LegendaryEffectId }
  | { readonly kind: 'set'; readonly setId: GearSetId }

export interface EffectItem extends ReviewItem {
  readonly play: EffectPlay
  readonly button: string
}

export interface EffectRow {
  readonly title: string
  readonly group: string
  readonly items: readonly EffectItem[]
}

const effect = (id: string, name: string, button: string, play: EffectPlay): EffectItem =>
  ({ section: 'effects', id, name, button, play })

const skillRows: readonly EffectRow[] = ALL_SKILL_SPECS.map((spec) => {
  const group = `Chiêu của ${sectLeader(spec.sect)}`
  const base: EffectPlay = { kind: 'skill', skillId: spec.id, variantId: null }
  if (spec.kind === 'buff') return { title: spec.name, group, items: [effect(`skill:${spec.id}`, spec.name, 'Xem', base)] }
  const variants = spec.variants.map(({ id, name }) => {
    const letter = id.endsWith('-a') ? 'A' : 'B'
    return effect(`skill:${id}`, `${spec.name} · ${letter}: ${name}`, `${letter}: ${name}`,
      { kind: 'skill', skillId: spec.id, variantId: id })
  })
  return {
    title: spec.name,
    group,
    items: [effect(`skill:${spec.id}`, `${spec.name} · Gốc`, 'Gốc', base), ...variants],
  }
})

const legendaryRows: readonly EffectRow[] = LEGENDARY_EFFECTS.map((effectId) => {
  const { name } = LEGENDARY_SPECS_BY_ID[effectId]
  return {
    title: name,
    group: 'Đồ truyền thuyết',
    items: [effect(`legendary:${effectId}`, name, 'Xem', { kind: 'legendary', effectId })],
  }
})

const setRows: readonly EffectRow[] = GEAR_SETS.map((setId) => {
  const name = `Bộ ${GEAR_SET_SPECS.find(({ id }) => id === setId)!.name}`
  return { title: name, group: 'Bộ đồ', items: [effect(`set:${setId}`, name, 'Xem', { kind: 'set', setId })] }
})

export const EFFECT_ROWS: readonly EffectRow[] = [...skillRows, ...legendaryRows, ...setRows]
export const EFFECT_ITEMS: readonly EffectItem[] = EFFECT_ROWS.flatMap(({ items }) => items)

export interface ZoneItem extends ReviewItem {
  readonly wave: number
}

const SCENE_ORDER: readonly ZoneSceneId[] = ['trucLam', 'trucLamDem', 'coTran', 'tuyetSon', 'maDien']

export const ZONE_ITEMS: readonly ZoneItem[] = SCENE_ORDER.map((scene) => {
  const { wave } = WAVE_TABLES_01_30.find(({ wave }) => sceneOfWave(wave) === scene)!
  const name = scene === 'trucLamDem' ? `${zoneName(wave)} (đêm mưa)` : zoneName(wave)
  return { section: 'zones', id: `zone:${scene}`, name, wave }
})

const byId = <Spec extends { readonly name: string }>(specs: readonly Spec[], id: (spec: Spec) => string) => {
  const names = new Map(specs.map((spec) => [id(spec).split(':').at(-1)!, spec.name]))
  return (wanted: string) => names.get(wanted)
}

const gemName = (id: string) => {
  const [element, tier] = id.split('-')
  return `${GEM_SPECS.find((gem) => gem.element === element)!.name} bậc ${tier}`
}

const PICKUP_NAMES: Readonly<Record<string, string>> = { xp: 'Kinh nghiệm', gold: 'Bạc', gear: 'Trang bị rơi' }

const ICON_GROUPS: Readonly<Record<IconGroup, { title: string; nameOf: (id: string) => string | undefined }>> = {
  skills: { title: 'Chiêu', nameOf: byId(ALL_SKILL_SPECS, ({ id }) => id) },
  gear: { title: 'Trang bị', nameOf: byId(GEAR_TEMPLATE_SPECS, ({ defId }) => defId) },
  legendary: { title: 'Truyền thuyết', nameOf: byId(Object.values(LEGENDARY_SPECS_BY_ID), ({ id }) => id) },
  gem: { title: 'Ngọc', nameOf: gemName },
  manual: { title: 'Bí kíp', nameOf: byId(MANUAL_SPECS, ({ id }) => id) },
  potion: { title: 'Đan dược', nameOf: byId(POTION_CATALOG, ({ id }) => id) },
  relic: { title: 'Di vật', nameOf: byId(RELIC_SPECS, ({ id }) => id) },
  event: { title: 'Sự kiện', nameOf: byId(EVENT_SPECS, ({ id }) => id) },
  affix: { title: 'Tinh anh', nameOf: byId(ELITE_AFFIX_SPECS, ({ id }) => id) },
  pickup: { title: 'Vật rơi', nameOf: (id) => PICKUP_NAMES[id] },
}

export interface IconItem extends ReviewItem {
  readonly icon: IconRef
  readonly label: string
}

export const ICON_SHELVES: readonly { readonly title: string; readonly items: readonly IconItem[] }[] =
  (Object.keys(ICON_GROUPS) as IconGroup[]).map((group) => {
    const { title, nameOf } = ICON_GROUPS[group]
    const items = ICON_IDS[group].map((id): IconItem => {
      const label = nameOf(id) ?? id
      return {
        section: 'icons',
        id: `icon:${group}/${id}`,
        name: `${label} (${title.toLowerCase()})`,
        label,
        icon: { group, id },
      }
    })
    return { title, items }
  })

export const ICON_ITEMS: readonly IconItem[] = ICON_SHELVES.flatMap(({ items }) => items)

export function reviewItems(): readonly ReviewItem[] {
  return [HERO_ITEMS, FOE_ITEMS, EFFECT_ITEMS, ZONE_ITEMS, ICON_ITEMS]
    .flatMap((items) => items.map(({ section, id, name }) => ({ section, id, name })))
}

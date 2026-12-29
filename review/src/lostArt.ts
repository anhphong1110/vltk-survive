import { BOOKS } from '../../src/art/effects/flipbook.ts'
import { COMMON_SHEETS, sheetFile } from '../../src/art/effects/vfxSheets.ts'
import { foeFrame } from '../../src/art/figures/foes.ts'
import { foeSheetFiles } from '../../src/art/foes/sheetFiles.ts'
import { foeArt, SKILL_ART } from '../../src/art/manifest.ts'
import { ZONE_SCENERY } from '../../src/art/scenery/zones.ts'
import { HERO_FILES } from '../../src/art/sheets.ts'
import { sceneOfWave } from '../../src/art/artGroups.ts'
import { ELEMENTS } from '../../src/contracts/elements.ts'
import type { HostileKindId } from '../../src/contracts/enemies.ts'
import { ALL_SKILL_SPECS } from '../../src/data/skills/catalog.ts'
import { FOE_ITEMS, HERO_ITEMS, ZONE_ITEMS } from './catalog.ts'

export type OwnersOf = (file: string) => readonly string[]

export function lostNotice(lost: readonly string[], ownersOf: OwnersOf): string {
  const filesByOwners = new Map<string, string[]>()
  for (const file of lost) {
    const owners = ownersOf(file).join(', ')
    if (owners) filesByOwners.set(owners, [...(filesByOwners.get(owners) ?? []), file])
  }
  const lines = [...filesByOwners].map(([owners, files]) => `${owners} (${files.join(', ')})`)
  return lines.length ? `Không tải được hình: ${lines.join(' · ')}` : ''
}

export const figuresOf = (kind: HostileKindId) =>
  [...new Map(ELEMENTS.map((element) => {
    const art = foeArt(kind, element)
    return [art.figure, art] as const
  })).values()]

const filesOfFoe = (kind: HostileKindId) => figuresOf(kind).flatMap(({ figure }) => {
  const { sheet, mask } = foeFrame(figure, 'run', 0, 0)
  return [...foeSheetFiles(figure), sheet, mask]
})

const heroesUsing = (file: string) => HERO_ITEMS.filter(({ sect }) => {
  const { frames, sheets } = HERO_FILES[sect]
  return frames === file || sheets.includes(file)
})

export const heroOwners: OwnersOf = (file) => heroesUsing(file).map(({ name }) => name)

export const foeOwners: OwnersOf = (file) =>
  FOE_ITEMS.filter(({ kind }) => filesOfFoe(kind).includes(file)).map(({ name }) => name)

export const zoneOwners: OwnersOf = (file) =>
  ZONE_ITEMS.filter(({ wave }) => {
    const { floor, border, props } = ZONE_SCENERY[sceneOfWave(wave)]
    return [floor, border, ...props.map((prop) => prop.file)].includes(file)
  }).map(({ name }) => name)

const SHARED_EFFECT_FILES = new Set([...Object.values(BOOKS).map(({ key }) => key), ...COMMON_SHEETS.map(sheetFile)])

export const effectOwners: OwnersOf = (file) => {
  const skills = ALL_SKILL_SPECS.filter(({ id }) => {
    const { books, sheets } = SKILL_ART[id]
    return [...books.map((book) => BOOKS[book].key), ...sheets.map(sheetFile)].includes(file)
  }).map(({ name }) => name)
  if (skills.length) return skills
  if (SHARED_EFFECT_FILES.has(file)) return ['hiệu ứng dùng chung']
  const others = [...heroOwners(file).map((name) => `mọi chiêu của ${name}`), ...foeOwners(file)]
  return others.length ? others : zoneOwners(file).map((name) => `nền ${name}`)
}

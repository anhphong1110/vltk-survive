import { ELEMENTS } from '../contracts/elements.ts'
import type { HostileKindId } from '../contracts/enemies.ts'
import type { SectId } from '../contracts/skills.ts'
import { zoneOfWave } from '../contracts/waves.ts'
import { ALL_BOSSES, ALL_ENEMIES } from '../data/roster.ts'
import { WAVE_TABLES_01_30 } from '../data/waves/w11_30.ts'
import { FIRE_SKILL_SHEETS, sheetFile } from './effects/vfxSheets.ts'
import { foeSheetFiles, STAND_IN_FOE } from './foes/sheetFiles.ts'
import { ICON_IDS, iconFile } from './iconIndex.ts'
import { artFiles, foeArt } from './manifest.ts'
import { ZONE_SCENERY } from './scenery/zones.ts'
import { HERO_FILES } from './sheets.ts'

export type ZoneSceneId = 'trucLam' | 'trucLamDem' | 'coTran' | 'tuyetSon' | 'maDien'
export type ArtGroup = 'common' | `zone:${ZoneSceneId}` | `sect:${SectId}`

const RAINY_NIGHT_WAVE = 5

const ZONE_SCENES: Record<ReturnType<typeof zoneOfWave>, ZoneSceneId> = {
  1: 'trucLam',
  2: 'coTran',
  3: 'tuyetSon',
  4: 'maDien',
}

export const sceneOfWave = (wave: number): ZoneSceneId =>
  wave === RAINY_NIGHT_WAVE ? 'trucLamDem' : ZONE_SCENES[zoneOfWave(wave)]

const figuresOf = (kind: HostileKindId) => [...new Set(ELEMENTS.map((element) => foeArt(kind, element).figure))]

const foeFiles = (kind: HostileKindId) => figuresOf(kind).flatMap(foeSheetFiles)

const SPECS = [...ALL_ENEMIES, ...ALL_BOSSES]

function withSummons(kind: HostileKindId): HostileKindId[] {
  const attacks = SPECS.find(({ id }) => id === kind)?.attacks ?? []
  return [kind, ...attacks.flatMap(({ delivery }) => (delivery.kind === 'summon' ? withSummons(delivery.enemyId) : []))]
}

function foeScenes(): Map<string, Set<ZoneSceneId>> {
  const scenes = new Map<string, Set<ZoneSceneId>>()
  for (const { wave, roster, bossId } of WAVE_TABLES_01_30) {
    const kinds: readonly HostileKindId[] = bossId ? [...roster, bossId] : roster
    for (const file of kinds.flatMap(withSummons).flatMap(foeFiles)) {
      scenes.set(file, (scenes.get(file) ?? new Set()).add(sceneOfWave(wave)))
    }
  }
  return scenes
}

const FOE_SCENES = foeScenes()

const STAND_IN_SHEETS = foeSheetFiles(STAND_IN_FOE)

const ZONE_ONLY_GROUPS: ReadonlyMap<string, ArtGroup> = new Map(
  [...FOE_SCENES]
    .filter(([file, scenes]) => scenes.size === 1 && !STAND_IN_SHEETS.includes(file))
    .map(([file, scenes]) => [file, `zone:${[...scenes][0]!}`]),
)

export const groupOf = (file: string): ArtGroup => ZONE_ONLY_GROUPS.get(file) ?? 'common'

const foeFilesIn = (group: ArtGroup) => [...FOE_SCENES.keys()].filter((file) => groupOf(file) === group)

const zoneFiles = (scene: ZoneSceneId) => {
  const { floor, border, props } = ZONE_SCENERY[scene]
  return [floor, border, ...props.map(({ file }) => file)]
}

const commonFiles = () => [
  ...artFiles(),
  ...ICON_IDS.affix.map((id) => iconFile({ group: 'affix', id })),
  ...foeFilesIn('common'),
]

export const sectOfGroup = (group: ArtGroup): SectId | null =>
  group.startsWith('sect:') ? (group.slice('sect:'.length) as SectId) : null

export function filesOf(group: ArtGroup): readonly string[] {
  if (group === 'common') return commonFiles()
  const sect = sectOfGroup(group)
  if (sect) {
    const { frames, sheets } = HERO_FILES[sect]
    return [frames, ...sheets, ...(sect === 'lietHoa' ? FIRE_SKILL_SHEETS.map(sheetFile) : [])]
  }
  const scene = group.slice('zone:'.length) as ZoneSceneId
  return [...zoneFiles(scene), ...foeFilesIn(group)]
}

export function groupsForWave(
  wave: number,
  sect: SectId,
): { readonly now: readonly ArtGroup[]; readonly next: readonly ArtGroup[] } {
  const scene = sceneOfWave(wave)
  const coming = [wave + 1, wave + 2].filter((ahead) => ahead <= WAVE_TABLES_01_30.length).map(sceneOfWave)
  return {
    now: ['common', `sect:${sect}`, `zone:${scene}`],
    next: [...new Set(coming)].filter((ahead) => ahead !== scene).map((ahead): ArtGroup => `zone:${ahead}`),
  }
}

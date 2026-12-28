import frames from '../../public/assets/art/foes/frames.json'
import zones from '../../public/assets/art/zones/zones.json'
import type { HostileKindId } from '../contracts/enemies.ts'
import { zoneOfWave } from '../contracts/waves.ts'
import { ALL_BOSSES, ALL_ENEMIES } from '../data/roster.ts'
import { WAVE_TABLES_01_30 } from '../data/waves/w11_30.ts'
import { ICON_IDS, iconFile } from './iconIndex.ts'
import { artFiles } from './manifest.ts'

export type ZoneSceneId = 'trucLam' | 'trucLamDem' | 'coTran' | 'tuyetSon' | 'maDien'
export type ArtGroup = 'common' | `zone:${ZoneSceneId}`
type FoeName = keyof typeof frames

const RAINY_NIGHT_WAVE = 5

const ZONE_SCENES: Record<ReturnType<typeof zoneOfWave>, ZoneSceneId> = {
  1: 'trucLam',
  2: 'coTran',
  3: 'tuyetSon',
  4: 'maDien',
}

const sceneOf = (wave: number): ZoneSceneId =>
  wave === RAINY_NIGHT_WAVE ? 'trucLamDem' : ZONE_SCENES[zoneOfWave(wave)]

const RENAMED_FOES: Partial<Record<HostileKindId, readonly FoeName[]>> = {
  'enemy:cuocPhi': ['thoPhi'],
  'enemy:noTruc': ['cungThu'],
  'enemy:tuyetLang': ['soi'],
  traiChuHacLam: ['traiChu'],
  hongDangNuongTu: ['hoaDangNuong'],
  songDaoHuynhDe: ['songSu0', 'songSu1'],
}

const paintingsOf = (kind: HostileKindId) =>
  RENAMED_FOES[kind] ?? [kind.replace('enemy:', '') as FoeName]

function foeFiles(kind: HostileKindId): string[] {
  return paintingsOf(kind).flatMap((name) => {
    const stem = frames[name].run > 0 ? name : `${name}-windup`
    return [`foes/${stem}.webp`, `foes/${stem}-mask.webp`]
  })
}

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
      scenes.set(file, (scenes.get(file) ?? new Set()).add(sceneOf(wave)))
    }
  }
  return scenes
}

const FOE_SCENES = foeScenes()

const foeFilesOnlyIn = (scene: ZoneSceneId) =>
  [...FOE_SCENES].filter(([, scenes]) => scenes.size === 1 && scenes.has(scene)).map(([file]) => file)

const sharedFoeFiles = () => [...FOE_SCENES].filter(([, scenes]) => scenes.size > 1).map(([file]) => file)

const zoneFiles = (scene: ZoneSceneId) => [
  `zones/${scene}/floor.webp`,
  `zones/${scene}/border.webp`,
  ...zones[scene].props.map(({ file }) => `zones/${scene}/${file}`),
]

const commonFiles = () => [
  ...artFiles(),
  ...ICON_IDS.affix.map((id) => iconFile({ group: 'affix', id })),
  ...sharedFoeFiles(),
]

export function filesOf(group: ArtGroup): readonly string[] {
  if (group === 'common') return commonFiles()
  const scene = group.slice('zone:'.length) as ZoneSceneId
  return [...zoneFiles(scene), ...foeFilesOnlyIn(scene)]
}

export function groupsForWave(wave: number): { readonly now: readonly ArtGroup[]; readonly next: readonly ArtGroup[] } {
  const scene = sceneOf(wave)
  const coming = [wave + 1, wave + 2].filter((ahead) => ahead <= WAVE_TABLES_01_30.length).map(sceneOf)
  return {
    now: ['common', `zone:${scene}`],
    next: [...new Set(coming)].filter((ahead) => ahead !== scene).map((ahead): ArtGroup => `zone:${ahead}`),
  }
}

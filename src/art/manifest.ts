import type { ElementId } from '../contracts/elements.ts'
import type { HostileKindId } from '../contracts/enemies.ts'
import { PICKUP_KINDS } from '../contracts/simEvents.ts'
import type { SkillId } from '../contracts/skills.ts'
import { zoneOfWave, type ZoneId } from '../contracts/waves.ts'
import { BOOKS } from './effects/flipbook.ts'
import { COMMON_SHEETS, sheetFile, type SheetName } from './effects/vfxSheets.ts'
import { SHEETS, type FoeKey } from './figures/foes.ts'
import { iconFile } from './iconIndex.ts'
import { BACKDROPS, type SceneKey } from './scenery/stage.ts'
import { HERO_FRAMES, HERO_SHEETS } from './sheets.ts'

export type { SceneKey }
export type BookName = keyof typeof BOOKS

export interface FoeArt {
  readonly figure: FoeKey
  readonly heightSu: number
  readonly temporary: boolean
}

export interface SkillArt {
  readonly books: readonly BookName[]
  readonly sheets: readonly SheetName[]
  readonly temporary: boolean
}

export interface WaveScene {
  readonly key: SceneKey
  readonly weather: 'rain' | 'snow' | null
  readonly temporary: boolean
}

const foe = (figure: FoeKey, heightSu: number): FoeArt => ({ figure, heightSu, temporary: false })
const standInFoe = (figure: FoeKey, heightSu: number): FoeArt => ({ figure, heightSu, temporary: true })

const FOES: Readonly<Record<HostileKindId, FoeArt>> = {
  'enemy:cuocPhi': foe('thoPhi', 95),
  'enemy:noTruc': foe('cungThu', 95),
  'enemy:tuyetLang': foe('soi', 52),
  'enemy:thietGiac': standInFoe('suTuDa', 60),
  'enemy:dangDong': standInFoe('chuongNut', 95),
  'enemy:hoaBinh': standInFoe('chuongNut', 95),
  'enemy:monVe': standInFoe('moGo', 95),
  'enemy:tanSu': standInFoe('cungThu', 95),
  'enemy:hanVu': standInFoe('cungThu', 85),
  'enemy:voNhan': standInFoe('cungThu', 90),
  'enemy:thuongBang': standInFoe('thoPhi', 95),
  'enemy:thachMon': standInFoe('traiChu', 110),
  traiChuHacLam: foe('traiChu', 150),
  hongDangNuongTu: foe('hoaDangNuong', 140),
  songDaoHuynhDe: foe('songSu0', 155),
  hanBangTruongLao: standInFoe('voDienTongSu', 160),
  huyetMaTuongQuan: standInFoe('traiChu', 180),
  voDienTongSu: foe('voDienTongSu', 170),
}

const WATER_TWIN = foe('songSu1', 135)
const UNKNOWN_FOE = standInFoe('thoPhi', 95)

export function foeArt(kind: HostileKindId, element: ElementId): FoeArt {
  if (kind === 'songDaoHuynhDe' && element === 'thuy') return WATER_TWIN
  return FOES[kind] ?? UNKNOWN_FOE
}

const skill = (books: readonly BookName[], sheets: readonly SheetName[] = []): SkillArt =>
  ({ books, sheets, temporary: false })
const standInSkill = (): SkillArt => ({ books: [], sheets: [], temporary: true })

export const SKILL_ART: Readonly<Record<SkillId, SkillArt>> = {
  lienLoi: skill(['cast', 'bolt', 'burst', 'slant']),
  loiTrong: skill(['cast', 'clap'], ['thunder/nova']),
  tranPhu: skill(['cast', 'array', 'ward', 'gust', 'burst']),
  thienTeTanLoi: skill(['cast', 'pillar', 'burst', 'slant'], ['thunder/nova']),
  nguLoiOanhDinh: skill(['cast', 'slant', 'pillar', 'burst'], ['thunder/nova']),
  hoTheLoiCuong: skill(['guardBack', 'guardFront'], ['thunder/nova']),
  danLoiQuyNguyen: skill(['cast', 'orb']),
  loiKiemTran: skill(['cast', 'burst'], ['thunder/loiKiemTran']),
  lietDiaChan: skill(['cast'], ['thunder/lietDiaChan']),
  loiTruongTran: skill(['cast'], ['thunder/loiTruongTran', 'thunder/nova']),
  thienLoiVong: skill(['cast', 'bolt', 'burst', 'gust'], ['thunder/thienLoiVong']),
  banThachLoiGiap: skill([], ['thunder/banThachLoiGiap', 'thunder/nova']),
  hoaTienLienChau: standInSkill(),
  phiDaoHoiToan: standInSkill(),
  viemBocTram: standInSkill(),
  hoaVuManThien: standInSkill(),
  xichViemXung: standInSkill(),
  phuongHoangNietBan: standInSkill(),
  hoaLienTram: standInSkill(),
  chuTuocAn: standInSkill(),
  cuuDuongLienHoa: standInSkill(),
  phanThanQuyet: standInSkill(),
  nhienHuyetCong: standInSkill(),
  duongViemHoTam: standInSkill(),
}

const ZONE_SCENES: Readonly<Record<ZoneId, WaveScene>> = {
  1: { key: 'day', weather: null, temporary: false },
  2: { key: 'town', weather: null, temporary: false },
  3: { key: 'snow', weather: 'snow', temporary: false },
  4: { key: 'night', weather: null, temporary: true },
}

const RAIN_WAVE = 5
const RAIN_SCENE: WaveScene = { key: 'night', weather: 'rain', temporary: false }

export function sceneOfWave(wave: number): WaveScene {
  return wave === RAIN_WAVE ? RAIN_SCENE : ZONE_SCENES[zoneOfWave(wave)]
}

export function artFiles(): readonly string[] {
  return [...new Set([
    HERO_FRAMES,
    ...HERO_SHEETS,
    ...Object.values(BACKDROPS),
    ...Object.values(SHEETS).flatMap(({ art, mask }) => [art, mask]),
    ...Object.values(BOOKS).map(({ key }) => key),
    ...COMMON_SHEETS.map(sheetFile),
    ...PICKUP_KINDS.map((id) => iconFile({ group: 'pickup', id })),
  ])]
}

const HEROES_ON_BORROWED_ART = ['hero:lietHoa']

const temporaryNames = (entries: Readonly<Record<string, { readonly temporary: boolean }>>, prefix = '') =>
  Object.entries(entries).filter(([, art]) => art.temporary).map(([name]) => `${prefix}${name}`)

export function temporaryArt(): readonly string[] {
  return [
    ...HEROES_ON_BORROWED_ART,
    ...temporaryNames(FOES),
    ...temporaryNames(SKILL_ART),
    ...temporaryNames(ZONE_SCENES, 'zone:'),
  ]
}

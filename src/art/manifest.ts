import type { ElementId } from '../contracts/elements.ts'
import type { HostileKindId } from '../contracts/enemies.ts'
import { PICKUP_KINDS } from '../contracts/simEvents.ts'
import type { SkillId } from '../contracts/skills.ts'
import { BOOKS } from './effects/flipbook.ts'
import { COMMON_SHEETS, sheetFile, type SheetName } from './effects/vfxSheets.ts'
import { SHEETS } from './figures/foes.ts'
import type { FoeName } from './foes/sheetFiles.ts'
import { iconFile } from './iconIndex.ts'

export type BookName = keyof typeof BOOKS

export interface FoeArt {
  readonly figure: FoeName
  readonly heightSu: number
}

export interface SkillArt {
  readonly books: readonly BookName[]
  readonly sheets: readonly SheetName[]
  readonly temporary: boolean
}

const foe = (figure: FoeName, heightSu: number): FoeArt => ({ figure, heightSu })

const FOES: Readonly<Record<HostileKindId, FoeArt>> = {
  'enemy:cuocPhi': foe('thoPhi', 95),
  'enemy:noTruc': foe('cungThu', 95),
  'enemy:tuyetLang': foe('soi', 52),
  'enemy:thietGiac': foe('thietGiac', 60),
  'enemy:dangDong': foe('dangDong', 95),
  'enemy:hoaBinh': foe('hoaBinh', 95),
  'enemy:monVe': foe('monVe', 95),
  'enemy:tanSu': foe('tanSu', 95),
  'enemy:hanVu': foe('hanVu', 85),
  'enemy:voNhan': foe('voNhan', 90),
  'enemy:thuongBang': foe('thuongBang', 95),
  'enemy:thachMon': foe('thachMon', 110),
  traiChuHacLam: foe('traiChu', 150),
  hongDangNuongTu: foe('hoaDangNuong', 140),
  songDaoHuynhDe: foe('songSu0', 155),
  hanBangTruongLao: foe('hanBangTruongLao', 160),
  huyetMaTuongQuan: foe('huyetMaTuongQuan', 180),
  voDienTongSu: foe('voDienTongSu', 170),
}

const WATER_TWIN = foe('songSu1', 135)
const UNKNOWN_FOE = foe('thoPhi', 95)

export function foeArt(kind: HostileKindId, element: ElementId): FoeArt {
  if (kind === 'songDaoHuynhDe' && element === 'thuy') return WATER_TWIN
  return FOES[kind] ?? UNKNOWN_FOE
}

const skill = (books: readonly BookName[], sheets: readonly SheetName[] = []): SkillArt =>
  ({ books, sheets, temporary: false })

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
  hoaTienLienChau: skill([], ['fire/hoaTienLienChau', 'fire/cast', 'fire/burst']),
  phiDaoHoiToan: skill([], ['fire/phiDaoHoiToan', 'fire/cast', 'fire/burst']),
  viemBocTram: skill([], ['fire/viemBocTram', 'fire/ring', 'fire/burst', 'fire/blast', 'fire/cast']),
  hoaVuManThien: skill([], ['fire/hoaVuManThien', 'fire/ring', 'fire/scorch', 'fire/burst', 'fire/cast']),
  xichViemXung: skill([], ['fire/xichViemXung', 'fire/ring', 'fire/scorch', 'fire/cast']),
  phuongHoangNietBan: skill([], [
    'fire/phuongHoangNietBan', 'fire/ring', 'fire/scorch', 'fire/blast', 'fire/burst', 'fire/cast',
  ]),
  hoaLienTram: skill([], ['fire/hoaLienTram', 'fire/burst', 'fire/burning', 'fire/cast']),
  chuTuocAn: skill([], ['fire/chuTuocAn', 'fire/burst', 'fire/blast', 'fire/cast']),
  cuuDuongLienHoa: skill([], ['fire/cuuDuongLienHoa', 'fire/ring', 'fire/burst', 'fire/blast', 'fire/cast']),
  phanThanQuyet: skill([], ['fire/ring', 'fire/burning']),
  nhienHuyetCong: skill([], ['fire/nhienHuyetCong', 'fire/cast']),
  duongViemHoTam: skill([], ['fire/duongViemHoTam', 'fire/blast']),
}

export function artFiles(): readonly string[] {
  return [...new Set([
    ...Object.values(SHEETS).flatMap(({ art, mask }) => [art, mask]),
    ...Object.values(BOOKS).map(({ key }) => key),
    ...COMMON_SHEETS.map(sheetFile),
    ...PICKUP_KINDS.map((id) => iconFile({ group: 'pickup', id })),
  ])]
}

const temporaryNames = (entries: Readonly<Record<string, { readonly temporary: boolean }>>) =>
  Object.entries(entries).filter(([, art]) => art.temporary).map(([name]) => name)

export function temporaryArt(): readonly string[] {
  return temporaryNames(SKILL_ART)
}

export type Element = 'kim' | 'moc' | 'thuy' | 'hoa' | 'tho'

export const ELEMENTS: readonly Element[] = ['kim', 'moc', 'thuy', 'hoa', 'tho']

export type ModeId = 'chinhTong' | 'dungHop' | 'loanVo'

export const MODE_IDS: readonly ModeId[] = ['chinhTong', 'dungHop', 'loanVo']

export type Tag = 'nay' | 'doc' | 'chay' | 'cham' | 'trieuHoi' | 'hutMau' | 'tamXa' | 'canChien' | 'vung'

export type SectId =
  | 'thietSon'
  | 'phiVan'
  | 'thanhDang'
  | 'bachLinh'
  | 'hanNguyet'
  | 'trieuAm'
  | 'xichDiem'
  | 'phanTam'
  | 'huyenLoi'
  | 'hoangSa'

export type NeigongId =
  | 'phanDon'
  | 'xaKich'
  | 'docTichTu'
  | 'thuNhanh'
  | 'hanKich'
  | 'hutMauKep'
  | 'hoaBao'
  | 'lieuMang'
  | 'loiNay'
  | 'khienCat'

export type Behavior =
  | 'nova'
  | 'projectile'
  | 'boomerang'
  | 'chain'
  | 'zone'
  | 'strike'
  | 'orbit'
  | 'summon'
  | 'guard'
  | 'pull'

export type Level3Effect = 'burn' | 'poison' | 'slow' | 'knockback' | 'leech' | 'pierce'

export interface SkillLevel {
  damage: number
  cooldown: number
  radius: number
  count: number
  duration: number
}

export type SkillLevels = readonly SkillLevel[]

export interface SkillDef {
  id: string
  name: string
  description: string
  sect: SectId
  behavior: Behavior
  tags: Tag[]
  price: number
  levels: SkillLevels
  level3Effect: Level3Effect
}

export interface SectDef {
  id: SectId
  name: string
  element: Element
}

export interface BaseStats {
  hp: number
  armor: number
  speed: number
  range: number
  attackSpeed: number
}

export interface Stats extends BaseStats {
  damage: number
  crit: number
  leech: number
  dashCooldown: number
  luck: number
}

export const GEAR_SLOTS = ['weapon', 'robe', 'hat', 'boots', 'charm'] as const

export type GearSlot = (typeof GEAR_SLOTS)[number]

export type Rarity = 'thuong' | 'quy' | 'hiem'

export interface GearDef {
  id: string
  name: string
  slot: GearSlot
  rarity: Rarity
  modifiers: Partial<Stats>
  setId?: string
  element?: Element
  hidden?: Partial<Stats>
}

export type RelicId = 'hoPhuHacLam' | 'denHongCham' | 'songDaoKhuyet' | 'matNaVoDien'

export type CharacterId =
  | 'lucTranNhac'
  | 'toYen'
  | 'macThanhDang'
  | 'aLinh'
  | 'bachSuong'
  | 'haiTrieu'
  | 'hongLac'
  | 'doanLiet'
  | 'truongCo'
  | 'saMan'

export interface CharacterDef {
  id: CharacterId
  name: string
  description: string
  sect: SectId
  starter: string
  base: BaseStats
  neigong: NeigongId
}

export interface NeigongDef {
  id: NeigongId
  description: string
}

import sheets from './sheets.json'

export type SheetName = keyof typeof sheets

export interface VfxSheet {
  width: number
  height: number
  columns: number
  frames: number
  footX: number
  footY: number
  loop: boolean
  soft: boolean
  rotate: boolean
  fps: number
  radius: number
}

export const VFX_SHEETS: Readonly<Record<SheetName, VfxSheet>> = sheets

export const sheetFile = (sheet: SheetName) => `${sheet}.webp`

const FIRE_STATUS_SHEETS: readonly SheetName[] = ['fire/bleed', 'fire/burning']

const isCommon = (sheet: SheetName) => sheet.startsWith('thunder/') || FIRE_STATUS_SHEETS.includes(sheet)

const ALL_SHEETS = Object.keys(sheets) as SheetName[]

export const COMMON_SHEETS: readonly SheetName[] = ALL_SHEETS.filter(isCommon)
export const FIRE_SKILL_SHEETS: readonly SheetName[] = ALL_SHEETS.filter((sheet) => !isCommon(sheet))

import { GEAR } from '../../src/data/gear'

export const ICON_COLUMNS = 7
export const ICON_ROWS = 6

export const ICON_IDS: readonly string[] = [
  'lienLoi', 'tuLoi', 'thienKiep', 'loiTrong', 'trongTran', 'duAm', 'tranPhu', 'hoThanPhu', 'danLoi',
  ...GEAR.map(gear => gear.id),
  'hoPhuHacLam', 'denHongCham', 'songDaoKhuyet', 'matNaVoDien',
]

export function iconCell(id: string): number {
  const cell = ICON_IDS.indexOf(id)
  if (cell < 0) throw new Error(`Không có biểu tượng cho ${id}`)
  return cell
}

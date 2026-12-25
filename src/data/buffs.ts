export type BuffId = 'tuLoi' | 'trongTran' | 'hoThanPhu'

export interface BuffDef {
  id: BuffId
  name: string
  description: string
  stat: 'damage' | 'attackSpeed' | 'guard'
  values: readonly number[]
}

export const BUFF_DURATION = 6
export const BUFF_COOLDOWN = 15

export const BUFFS: readonly BuffDef[] = [
  { id: 'tuLoi', name: 'Tụ Lôi', description: 'Tăng sát thương', stat: 'damage', values: [20, 28, 36, 43, 50] },
  { id: 'trongTran', name: 'Trống Trận', description: 'Tăng tốc độ ra chiêu', stat: 'attackSpeed', values: [25, 32, 40, 48, 55] },
  { id: 'hoThanPhu', name: 'Hộ Thân Phù', description: 'Giảm sát thương nhận', stat: 'guard', values: [25, 32, 38, 44, 50] },
]

export function buffById(id: BuffId): BuffDef {
  return BUFFS.find((buff) => buff.id === id)!
}

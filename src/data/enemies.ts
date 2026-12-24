export type EnemyKind = 'chumTinh' | 'roiGiay'

export interface EnemyDef {
  id: EnemyKind
  name: string
  hp: number
  speed: number
  damage: number
  radius: number
  coins: number
  groupSize: number
}

export const ENEMIES: Record<EnemyKind, EnemyDef> = {
  chumTinh: { id: 'chumTinh', name: 'Chum tinh', hp: 20, speed: 60, damage: 8, radius: 12, coins: 1, groupSize: 1 },
  roiGiay: { id: 'roiGiay', name: 'Rối giấy', hp: 8, speed: 75, damage: 4, radius: 9, coins: 1, groupSize: 6 },
}

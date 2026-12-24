export type EnemyKind = 'chumTinh' | 'roiGiay' | 'denLongMa' | 'suTuDa' | 'chuongNut' | 'moGo'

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
  chumTinh: { id: 'chumTinh', name: 'Chum tinh', hp: 20, speed: 85, damage: 14, radius: 12, coins: 1, groupSize: 1 },
  roiGiay: { id: 'roiGiay', name: 'Rối giấy', hp: 8, speed: 110, damage: 9, radius: 9, coins: 1, groupSize: 6 },
  denLongMa: { id: 'denLongMa', name: 'Đèn lồng ma', hp: 16, speed: 60, damage: 12, radius: 11, coins: 2, groupSize: 1 },
  suTuDa: { id: 'suTuDa', name: 'Sư tử đá', hp: 60, speed: 60, damage: 20, radius: 14, coins: 3, groupSize: 1 },
  chuongNut: { id: 'chuongNut', name: 'Chuông nứt', hp: 30, speed: 70, damage: 14, radius: 13, coins: 2, groupSize: 1 },
  moGo: { id: 'moGo', name: 'Mõ gỗ', hp: 35, speed: 60, damage: 12, radius: 12, coins: 2, groupSize: 1 },
}

export const LANTERN = {
  nearest: 120,
  farthest: 160,
  range: 180,
  interval: 2.2,
  shotSpeed: 140,
  shotRadius: 6,
  shotDamage: 14,
  shotDuration: 2.5,
}

export const LION = {
  triggerRange: 160,
  warning: 0.8,
  chargeLength: 220,
  chargeSpeed: 360,
  chargeDamage: 30,
  cooldown: 3,
}

export const BELL = { warning: 0.8, blastRadius: 60, blastDamage: 24 }

export const DRUM = { reach: 90, haste: 1.25 }

export type EnemyKind = 'thoPhi' | 'soi' | 'cungThu' | 'suTuDa' | 'chuongNut' | 'moGo'

export interface EnemyDef {
  id: EnemyKind
  name: string
  hp: number
  speed: number
  damage: number
  radius: number
  coins: number
  exp: number
  groupSize: number
}

export const ENEMIES: Record<EnemyKind, EnemyDef> = {
  thoPhi: { id: 'thoPhi', name: 'Thổ phỉ', hp: 20, speed: 70, damage: 8, radius: 12, coins: 1, exp: 1, groupSize: 1 },
  soi: { id: 'soi', name: 'Sói', hp: 8, speed: 90, damage: 4, radius: 9, coins: 1, exp: 1, groupSize: 6 },
  cungThu: { id: 'cungThu', name: 'Cung thủ', hp: 16, speed: 60, damage: 14, radius: 11, coins: 2, exp: 2, groupSize: 1 },
  suTuDa: { id: 'suTuDa', name: 'Hổ', hp: 60, speed: 70, damage: 16, radius: 14, coins: 3, exp: 4, groupSize: 1 },
  chuongNut: { id: 'chuongNut', name: 'Kẻ ôm thuốc nổ', hp: 30, speed: 75, damage: 16, radius: 13, coins: 2, exp: 3, groupSize: 1 },
  moGo: { id: 'moGo', name: 'Lính đánh trống lệnh', hp: 35, speed: 60, damage: 14, radius: 12, coins: 2, exp: 3, groupSize: 1 },
}

export const ARCHER = {
  nearest: 120,
  farthest: 160,
  range: 180,
  interval: 2.2,
  shotSpeed: 140,
  shotRadius: 6,
  shotDamage: 18,
  shotDuration: 2.5,
}

export const LION = {
  triggerRange: 160,
  warning: 0.8,
  chargeLength: 220,
  chargeSpeed: 360,
  chargeDamage: 35,
  cooldown: 3,
}

export const BELL = { warning: 0.8, blastRadius: 60, blastDamage: 60 }

export const DRUM = { reach: 90, haste: 1.25 }

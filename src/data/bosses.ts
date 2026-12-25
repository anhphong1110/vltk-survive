import type { BossId } from './waves'

export interface BossStats {
  name: string
  hp: number
  count: number
  speed: number
  damage: number
  radius: number
  coins: number
  exp: number
}

export const BOSS_STATS: Record<BossId, BossStats> = {
  traiChu: { name: 'Trại Chủ Hắc Lâm', hp: 2800, count: 1, speed: 45, damage: 22, radius: 30, coins: 30, exp: 60 },
  hoaDangNuong: { name: 'Hồng Đăng Nương Tử', hp: 7000, count: 1, speed: 50, damage: 24, radius: 28, coins: 50, exp: 150 },
  songSu: { name: 'Song Đao Huynh Đệ', hp: 9000, count: 2, speed: 90, damage: 30, radius: 26, coins: 40, exp: 125 },
  voDienTongSu: { name: 'Vô Diện Tông Sư', hp: 24000, count: 1, speed: 70, damage: 45, radius: 32, coins: 100, exp: 0 },
}

export function isBoss(kind: string): kind is BossId {
  return Object.hasOwn(BOSS_STATS, kind)
}

export const BOSS_RULES = { openingDelay: 2, maxSlow: 0.3, spawnShare: 0.35, coinWindow: 60 }

export const TRAI_CHU = { interval: 3, broodSize: 3, broodLimit: 20, broodSpread: 0.7, birthWarning: 0.7 }

export interface RingStyle {
  slots: number
  missing: number
  speed: number
  radius: number
  damage: number
  duration: number
  aimSpread: number
}

export const HOA_DANG = { nearest: 110, farthest: 160, range: 320, interval: 2.6 }

export const HOA_DANG_RING: RingStyle = {
  slots: 24,
  missing: 3,
  speed: 90,
  radius: 6,
  damage: 16,
  duration: 4.5,
  aimSpread: Math.PI / 3,
}

export const SONG_SU = {
  warning: 0.8,
  chargeLength: 340,
  chargeSpeed: 420,
  chargeDamage: 34,
  cooldown: 0,
  period: 4.5,
  gather: 1.5,
  announceWindow: 0.25,
  postOffset: 130,
  leapSpeed: 750,
}

export const VO_DIEN = {
  nearest: 100,
  farthest: 140,
  interval: 3,
  kim: { lines: 5, spread: 0.35, length: 420, warning: 0.9, damage: 28 },
  moc: { fields: 3, scatter: 120, size: 50, warning: 0.9, damage: 10, linger: { duration: 3, interval: 0.5 } },
  thuy: { ...HOA_DANG_RING, speed: 100, damage: 20 },
  hoa: { meteors: 7, scatter: 150, size: 36, warning: 0.8, damage: 30 },
  tho: { size: 170, warning: 1.2, damage: 42 },
}

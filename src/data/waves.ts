import { BOSS_RULES } from './bosses'
import type { EnemyKind } from './enemies'

export type BossId = 'chumTo' | 'hoaDangNuong' | 'songSu' | 'voDienTongSu'

export type SceneId = 'trucLam' | 'coTran' | 'tuyetSon'

export interface WaveDef {
  duration: number | null
  boss: BossId | null
  scene: SceneId
  spawnRate: number
  hpScale: number
}

export interface SpawnEntry {
  kind: EnemyKind
  fromWave: number
  weight: number
}

const SPAWNS: SpawnEntry[] = [
  { kind: 'chumTinh', fromWave: 1, weight: 100 },
  { kind: 'roiGiay', fromWave: 1, weight: 15 },
  { kind: 'denLongMa', fromWave: 3, weight: 10 },
  { kind: 'suTuDa', fromWave: 6, weight: 8 },
  { kind: 'chuongNut', fromWave: 8, weight: 6 },
  { kind: 'moGo', fromWave: 11, weight: 4 },
  { kind: 'denLongMa', fromWave: 12, weight: 8 },
  { kind: 'suTuDa', fromWave: 13, weight: 8 },
]

export function spawnMix(wave: number): SpawnEntry[] {
  return SPAWNS.filter((entry) => wave >= entry.fromWave)
}

export const FINAL_WAVE = 20

const BOSSES: Partial<Record<number, BossId>> = { 5: 'chumTo', 10: 'hoaDangNuong', 15: 'songSu', 20: 'voDienTongSu' }
const OPENING_DURATIONS = [30, 35, 40, 45, 50, 55]
const FULL_DURATION = 60

export function waveDef(wave: number): WaveDef {
  const boss = BOSSES[wave] ?? null
  const past = wave - 1
  return {
    duration: boss ? null : (OPENING_DURATIONS[past] ?? FULL_DURATION),
    boss,
    scene: sceneOf(wave),
    spawnRate: (4 + 0.8 * past + 0.03 * past ** 2) * (boss ? BOSS_RULES.spawnShare : 1),
    hpScale: 1 + 0.14 * past + 0.0025 * past ** 3,
  }
}

function sceneOf(wave: number): SceneId {
  if (wave <= 7) return 'trucLam'
  return wave <= 14 ? 'coTran' : 'tuyetSon'
}

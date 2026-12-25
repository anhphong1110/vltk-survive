export type UnlockCondition =
  | { type: 'kills'; count: number }
  | { type: 'wave'; wave: number }
  | { type: 'rank'; level: number }
  | { type: 'bossKill'; belowHpRatio: number }
  | { type: 'win' }

export interface MilestoneDef {
  characterId: string
  description: string
  condition: UnlockCondition
}

export const STARTING_CHARACTERS: readonly string[] = ['truongCo', 'bachSuong', 'lucTranNhac']

export const MILESTONES: readonly MilestoneDef[] = [
  { characterId: 'hongLac', description: 'Hạ 1.000 quái, tính cộng dồn', condition: { type: 'kills', count: 1000 } },
  { characterId: 'toYen', description: 'Qua màn 5', condition: { type: 'wave', wave: 5 } },
  { characterId: 'macThanhDang', description: 'Qua màn 10', condition: { type: 'wave', wave: 10 } },
  { characterId: 'aLinh', description: 'Luyện một chiêu lên cấp 10', condition: { type: 'rank', level: 10 } },
  { characterId: 'haiTrieu', description: 'Qua màn 15', condition: { type: 'wave', wave: 15 } },
  { characterId: 'doanLiet', description: 'Hạ một boss khi còn dưới 30% máu', condition: { type: 'bossKill', belowHpRatio: 0.3 } },
  { characterId: 'saMan', description: 'Thắng một ván', condition: { type: 'win' } },
]

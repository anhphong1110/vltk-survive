export type PerkId = 'duAm' | 'danLoi'

export interface PerkDef {
  id: PerkId
  name: string
  description: string
  values: readonly { scale: number; count: number }[]
}

export const PERKS: readonly PerkDef[] = [
  {
    id: 'duAm', name: 'Dư Âm', description: 'Cuồng Phong Sậu Điện dội lại',
    values: [
      { scale: 0.4, count: 1 },
      { scale: 0.5, count: 1 },
      { scale: 0.6, count: 1 },
      { scale: 0.7, count: 1 },
      { scale: 0.8, count: 2 },
    ],
  },
  {
    id: 'danLoi', name: 'Dẫn Lôi', description: 'Thiên Lôi Chấn Nhạc nổ gọi sét',
    values: [
      { scale: 0.4, count: 1 },
      { scale: 0.45, count: 2 },
      { scale: 0.5, count: 2 },
      { scale: 0.55, count: 3 },
      { scale: 0.6, count: 3 },
    ],
  },
]

export function perkById(id: PerkId): PerkDef {
  return PERKS.find((perk) => perk.id === id)!
}

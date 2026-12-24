import type { SkillDef } from '../types'
import { levels } from './levels'

export const HOA_SKILLS: readonly SkillDef[] = [
  {
    id: 'phaoLoi', name: 'Pháo Lôi', description: 'Pháo nổ lan',
    sect: 'xichDiem', behavior: 'strike', tags: ['chay', 'vung'], price: 45, level3Effect: 'knockback',
    levels: levels({ damage: 24, cooldown: 1.5, radius: 75, count: 2, duration: 0 }, { count: 3 }),
  },
  {
    id: 'hoaLo', name: 'Hỏa Lộ', description: 'Vệt lửa dưới chân',
    sect: 'xichDiem', behavior: 'zone', tags: ['chay', 'vung'], price: 45, level3Effect: 'slow',
    levels: levels({ damage: 5, cooldown: 0.6, radius: 35, count: 1, duration: 2.5 }, { radius: 48 }),
  },
  {
    id: 'hoaXa', name: 'Hỏa Xà', description: 'Rắn lửa',
    sect: 'xichDiem', behavior: 'projectile', tags: ['chay', 'tamXa'], price: 55, level3Effect: 'pierce',
    levels: levels({ damage: 20, cooldown: 1.6, radius: 22, count: 1, duration: 2 }, { count: 2 }),
  },
  {
    id: 'thienHoa', name: 'Thiên Hoa', description: 'Pháo hoa rơi khắp màn hình',
    sect: 'xichDiem', behavior: 'strike', tags: ['chay', 'vung'], price: 75, level3Effect: 'knockback',
    levels: levels({ damage: 20, cooldown: 4, radius: 55, count: 8, duration: 0 }, { count: 12 }),
  },
  {
    id: 'lietQuyen', name: 'Liệt Quyền', description: 'Đấm liên hoàn',
    sect: 'phanTam', behavior: 'nova', tags: ['canChien'], price: 45, level3Effect: 'knockback',
    levels: levels({ damage: 17, cooldown: 0.7, radius: 95, count: 1, duration: 0 }, { radius: 118 }),
  },
  {
    id: 'hoaCuoc', name: 'Hỏa Cước', description: 'Đá vòng',
    sect: 'phanTam', behavior: 'orbit', tags: ['canChien', 'chay'], price: 50, level3Effect: 'knockback',
    levels: levels({ damage: 12, cooldown: 1, radius: 75, count: 1, duration: 2 }, { count: 2 }),
  },
  {
    id: 'nhienHuyet', name: 'Nhiên Huyết', description: 'Tốn máu, nổ lớn',
    sect: 'phanTam', behavior: 'nova', tags: ['canChien', 'chay'], price: 65, level3Effect: 'leech',
    levels: levels({ damage: 45, cooldown: 3.5, radius: 160, count: 1, duration: 0 }, { radius: 200 }),
  },
  {
    id: 'tamDiem', name: 'Tâm Diệm', description: 'Lửa quanh mình',
    sect: 'phanTam', behavior: 'zone', tags: ['chay', 'canChien'], price: 55, level3Effect: 'leech',
    levels: levels({ damage: 5, cooldown: 0.5, radius: 75, count: 1, duration: 0.5 }, { radius: 98 }),
  },
]

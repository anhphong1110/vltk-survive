import type { SkillDef } from '../types'
import { levels } from './levels'

export const MOC_SKILLS: readonly SkillDef[] = [
  {
    id: 'docVu', name: 'Độc Vụ', description: 'Vũng độc',
    sect: 'thanhDang', behavior: 'zone', tags: ['doc', 'vung'], price: 18, level3Effect: 'slow',
    levels: levels({ damage: 8, cooldown: 1.8, radius: 80, count: 1, duration: 3 }, { radius: 105 }),
  },
  {
    id: 'trienCan', name: 'Triền Căn', description: 'Rễ trói',
    sect: 'thanhDang', behavior: 'zone', tags: ['cham', 'vung'], price: 20, level3Effect: 'poison',
    levels: levels({ damage: 7, cooldown: 3, radius: 70, count: 1, duration: 2.5 }, { count: 2 }),
  },
  {
    id: 'baoNang', name: 'Bạo Nang', description: 'Nang độc nổ',
    sect: 'thanhDang', behavior: 'strike', tags: ['doc', 'vung'], price: 24, level3Effect: 'poison',
    levels: levels({ damage: 26, cooldown: 2.6, radius: 70, count: 1, duration: 0 }, { radius: 90 }),
  },
  {
    id: 'phiDiep', name: 'Phi Diệp', description: 'Lá độc đuổi mục tiêu',
    sect: 'thanhDang', behavior: 'projectile', tags: ['doc', 'tamXa'], price: 20, level3Effect: 'poison',
    levels: levels({ damage: 9, cooldown: 1.2, radius: 10, count: 3, duration: 2 }, { count: 5 }),
  },
  {
    id: 'goiBao', name: 'Gọi Báo', description: 'Báo vồ',
    sect: 'bachLinh', behavior: 'summon', tags: ['trieuHoi'], price: 20, level3Effect: 'knockback',
    levels: levels({ damage: 16, cooldown: 1.5, radius: 50, count: 1, duration: 6 }, { count: 2 }),
  },
  {
    id: 'goiUng', name: 'Gọi Ưng', description: 'Ưng bổ nhào',
    sect: 'bachLinh', behavior: 'summon', tags: ['trieuHoi'], price: 22, level3Effect: 'pierce',
    levels: levels({ damage: 22, cooldown: 2.2, radius: 40, count: 1, duration: 6 }, { count: 2 }),
  },
  {
    id: 'ongDan', name: 'Ong Đàn', description: 'Bầy ong',
    sect: 'bachLinh', behavior: 'summon', tags: ['trieuHoi'], price: 20, level3Effect: 'poison',
    levels: levels({ damage: 4, cooldown: 0.6, radius: 12, count: 5, duration: 5 }, { count: 8 }),
  },
  {
    id: 'linhMoc', name: 'Linh Mộc', description: 'Cây thần hồi máu',
    sect: 'bachLinh', behavior: 'summon', tags: ['trieuHoi', 'hutMau'], price: 28, level3Effect: 'leech',
    levels: levels({ damage: 3, cooldown: 8, radius: 90, count: 1, duration: 5 }, { radius: 120 }),
  },
]

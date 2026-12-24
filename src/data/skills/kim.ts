import type { SkillDef } from '../types'
import { levels } from './levels'

export const KIM_SKILLS: readonly SkillDef[] = [
  {
    id: 'chanChungKich', name: 'Chấn Chung Kích', description: 'Sóng quanh mình',
    sect: 'thietSon', behavior: 'nova', tags: ['canChien'], price: 45, level3Effect: 'knockback',
    levels: levels({ damage: 20, cooldown: 1.6, radius: 110, count: 1, duration: 0 }, { radius: 140 }),
  },
  {
    id: 'thietBich', name: 'Thiết Bích', description: 'Khiên chặn đòn',
    sect: 'thietSon', behavior: 'guard', tags: ['canChien'], price: 50, level3Effect: 'knockback',
    levels: levels({ damage: 50, cooldown: 5, radius: 60, count: 2, duration: 4 }, { count: 3 }),
  },
  {
    id: 'lacChuy', name: 'Lạc Chùy', description: 'Búa rơi',
    sect: 'thietSon', behavior: 'strike', tags: ['vung'], price: 55, level3Effect: 'slow',
    levels: levels({ damage: 45, cooldown: 2, radius: 70, count: 1, duration: 0 }, { count: 2 }),
  },
  {
    id: 'vanDinh', name: 'Vạn Đinh', description: 'Đinh bắn tỏa',
    sect: 'thietSon', behavior: 'projectile', tags: ['tamXa'], price: 50, level3Effect: 'pierce',
    levels: levels({ damage: 12, cooldown: 1.3, radius: 9, count: 8, duration: 0.8 }, { count: 12 }),
  },
  {
    id: 'hoiYenDao', name: 'Hồi Yến Đao', description: 'Đao bay về',
    sect: 'phiVan', behavior: 'boomerang', tags: ['tamXa'], price: 45, level3Effect: 'pierce',
    levels: levels({ damage: 26, cooldown: 1.2, radius: 24, count: 2, duration: 1.4 }, { count: 3 }),
  },
  {
    id: 'xuyenVan', name: 'Xuyên Vân', description: 'Phi đao xuyên hàng',
    sect: 'phiVan', behavior: 'projectile', tags: ['tamXa'], price: 50, level3Effect: 'knockback',
    levels: levels({ damage: 24, cooldown: 1.2, radius: 14, count: 1, duration: 1 }, { count: 2 }),
  },
  {
    id: 'manThienVu', name: 'Mãn Thiên Vũ', description: 'Mưa đao',
    sect: 'phiVan', behavior: 'strike', tags: ['tamXa', 'vung'], price: 70, level3Effect: 'slow',
    levels: levels({ damage: 12, cooldown: 3, radius: 36, count: 8, duration: 0 }, { count: 12 }),
  },
  {
    id: 'anhDao', name: 'Ảnh Đao', description: 'Đao xoay quanh mình',
    sect: 'phiVan', behavior: 'orbit', tags: ['canChien'], price: 55, level3Effect: 'leech',
    levels: levels({ damage: 13, cooldown: 0.6, radius: 85, count: 2, duration: 3 }, { count: 3 }),
  },
]

import type { SkillDef } from '../types'
import { levels } from './levels'

export const KIM_SKILLS: readonly SkillDef[] = [
  {
    id: 'chanChungKich', name: 'Chấn Chung Kích', description: 'Sóng quanh mình',
    sect: 'thietSon', behavior: 'nova', tags: ['canChien'], price: 18, level3Effect: 'knockback',
    levels: levels({ damage: 14, cooldown: 1.6, radius: 110, count: 1, duration: 0 }, { radius: 140 }),
  },
  {
    id: 'thietBich', name: 'Thiết Bích', description: 'Khiên chặn đòn',
    sect: 'thietSon', behavior: 'guard', tags: ['canChien'], price: 20, level3Effect: 'knockback',
    levels: levels({ damage: 15, cooldown: 7, radius: 40, count: 1, duration: 4 }, { count: 2 }),
  },
  {
    id: 'lacChuy', name: 'Lạc Chùy', description: 'Búa rơi',
    sect: 'thietSon', behavior: 'strike', tags: ['vung'], price: 22, level3Effect: 'slow',
    levels: levels({ damage: 30, cooldown: 2.4, radius: 60, count: 1, duration: 0 }, { count: 2 }),
  },
  {
    id: 'vanDinh', name: 'Vạn Đinh', description: 'Đinh bắn tỏa',
    sect: 'thietSon', behavior: 'projectile', tags: ['tamXa'], price: 20, level3Effect: 'pierce',
    levels: levels({ damage: 7, cooldown: 1.4, radius: 8, count: 8, duration: 0.8 }, { count: 12 }),
  },
  {
    id: 'hoiYenDao', name: 'Hồi Yến Đao', description: 'Đao bay về',
    sect: 'phiVan', behavior: 'boomerang', tags: ['tamXa'], price: 18, level3Effect: 'pierce',
    levels: levels({ damage: 20, cooldown: 1.3, radius: 24, count: 2, duration: 1.4 }, { count: 3 }),
  },
  {
    id: 'xuyenVan', name: 'Xuyên Vân', description: 'Phi đao xuyên hàng',
    sect: 'phiVan', behavior: 'projectile', tags: ['tamXa'], price: 20, level3Effect: 'knockback',
    levels: levels({ damage: 18, cooldown: 1.3, radius: 12, count: 1, duration: 1 }, { count: 2 }),
  },
  {
    id: 'manThienVu', name: 'Mãn Thiên Vũ', description: 'Mưa đao',
    sect: 'phiVan', behavior: 'strike', tags: ['tamXa', 'vung'], price: 28, level3Effect: 'slow',
    levels: levels({ damage: 12, cooldown: 3, radius: 36, count: 8, duration: 0 }, { count: 12 }),
  },
  {
    id: 'anhDao', name: 'Ảnh Đao', description: 'Đao xoay quanh mình',
    sect: 'phiVan', behavior: 'orbit', tags: ['canChien'], price: 22, level3Effect: 'leech',
    levels: levels({ damage: 9, cooldown: 0.6, radius: 80, count: 2, duration: 3 }, { count: 3 }),
  },
]

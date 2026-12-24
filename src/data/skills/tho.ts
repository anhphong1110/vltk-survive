import type { SkillDef } from '../types'
import { levels } from './levels'

export const THO_SKILLS: readonly SkillDef[] = [
  {
    id: 'lienLoi', name: 'Liên Lôi', description: 'Sét nảy',
    sect: 'huyenLoi', behavior: 'chain', tags: ['nay'], price: 45, level3Effect: 'slow',
    levels: levels({ damage: 22, cooldown: 1.2, radius: 170, count: 5, duration: 0 }, { count: 7 }),
  },
  {
    id: 'tranPhu', name: 'Trấn Phù', description: 'Bùa nổ',
    sect: 'huyenLoi', behavior: 'strike', tags: ['vung'], price: 55, level3Effect: 'knockback',
    levels: levels({ damage: 36, cooldown: 2.2, radius: 80, count: 1, duration: 0 }, { count: 2 }),
  },
  {
    id: 'loiTrong', name: 'Lôi Trống', description: 'Sóng trống',
    sect: 'huyenLoi', behavior: 'nova', tags: ['vung'], price: 50, level3Effect: 'knockback',
    levels: levels({ damage: 24, cooldown: 1.8, radius: 135, count: 1, duration: 0 }, { radius: 170 }),
  },
  {
    id: 'thienKiep', name: 'Thiên Kiếp', description: 'Sét đánh khắp màn hình',
    sect: 'huyenLoi', behavior: 'strike', tags: ['vung'], price: 75, level3Effect: 'burn',
    levels: levels({ damage: 36, cooldown: 3.5, radius: 50, count: 6, duration: 0 }, { count: 9 }),
  },
  {
    id: 'luuSa', name: 'Lưu Sa', description: 'Hố hút quái',
    sect: 'hoangSa', behavior: 'pull', tags: ['vung'], price: 45, level3Effect: 'slow',
    levels: levels({ damage: 10, cooldown: 2.5, radius: 100, count: 1, duration: 2.5 }, { radius: 130 }),
  },
  {
    id: 'saBao', name: 'Sa Bạo', description: 'Bão cát xoay',
    sect: 'hoangSa', behavior: 'orbit', tags: ['vung'], price: 55, level3Effect: 'knockback',
    levels: levels({ damage: 8, cooldown: 0.7, radius: 95, count: 3, duration: 3 }, { count: 4 }),
  },
  {
    id: 'thachTran', name: 'Thạch Trận', description: 'Đá mọc',
    sect: 'hoangSa', behavior: 'strike', tags: ['vung'], price: 60, level3Effect: 'knockback',
    levels: levels({ damage: 22, cooldown: 2.6, radius: 45, count: 4, duration: 0 }, { count: 6 }),
  },
  {
    id: 'saNhan', name: 'Sa Nhẫn', description: 'Lưỡi cát',
    sect: 'hoangSa', behavior: 'boomerang', tags: ['tamXa'], price: 50, level3Effect: 'pierce',
    levels: levels({ damage: 15, cooldown: 1.6, radius: 26, count: 1, duration: 1.4 }, { count: 2 }),
  },
]

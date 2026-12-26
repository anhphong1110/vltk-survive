import type { SkillDef } from '../types'
import { levels } from './levels'

export const THO_SKILLS: readonly SkillDef[] = [
  {
    id: 'lienLoi', name: 'Thiên Tế Tấn Lôi', description: 'Sét trắng nảy qua nhiều địch',
    sect: 'huyenLoi', behavior: 'chain', tags: ['nay'], price: 18, level3Effect: 'slow',
    levels: levels({ damage: 14, cooldown: 1.3, radius: 170, count: 5, duration: 0 }, { count: 7 }),
  },
  {
    id: 'tranPhu', name: 'Thiên Lôi Chấn Nhạc', description: 'Trận bùa gọi thiên lôi giáng xuống',
    sect: 'huyenLoi', behavior: 'strike', tags: ['vung'], price: 22, level3Effect: 'knockback',
    levels: levels({ damage: 28, cooldown: 2.4, radius: 75, count: 1, duration: 0 }, { count: 2 }),
  },
  {
    id: 'loiTrong', name: 'Cuồng Phong Sậu Điện', description: 'Lốc cuốn sấm sét quanh người',
    sect: 'huyenLoi', behavior: 'nova', tags: ['vung'], price: 20, level3Effect: 'knockback',
    levels: levels({ damage: 16, cooldown: 2, radius: 130, count: 1, duration: 0 }, { radius: 165 }),
  },
  {
    id: 'thienKiep', name: 'Lôi Động Cửu Thiên', description: 'Trụ sét giáng khắp màn hình',
    sect: 'huyenLoi', behavior: 'strike', tags: ['vung'], price: 30, level3Effect: 'burn',
    levels: levels({ damage: 28, cooldown: 4, radius: 45, count: 6, duration: 0 }, { count: 9 }),
  },
  {
    id: 'luuSa', name: 'Lưu Sa', description: 'Hố hút quái',
    sect: 'hoangSa', behavior: 'pull', tags: ['vung'], price: 18, level3Effect: 'slow',
    levels: levels({ damage: 10, cooldown: 2.5, radius: 100, count: 1, duration: 2.5 }, { radius: 130 }),
  },
  {
    id: 'saBao', name: 'Sa Bạo', description: 'Bão cát xoay',
    sect: 'hoangSa', behavior: 'orbit', tags: ['vung'], price: 22, level3Effect: 'knockback',
    levels: levels({ damage: 8, cooldown: 0.7, radius: 95, count: 3, duration: 3 }, { count: 4 }),
  },
  {
    id: 'thachTran', name: 'Thạch Trận', description: 'Đá mọc',
    sect: 'hoangSa', behavior: 'strike', tags: ['vung'], price: 24, level3Effect: 'knockback',
    levels: levels({ damage: 22, cooldown: 2.6, radius: 45, count: 4, duration: 0 }, { count: 6 }),
  },
  {
    id: 'saNhan', name: 'Sa Nhẫn', description: 'Lưỡi cát',
    sect: 'hoangSa', behavior: 'boomerang', tags: ['tamXa'], price: 20, level3Effect: 'pierce',
    levels: levels({ damage: 15, cooldown: 1.6, radius: 26, count: 1, duration: 1.4 }, { count: 2 }),
  },
]

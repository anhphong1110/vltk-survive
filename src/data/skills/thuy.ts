import type { SkillDef } from '../types'
import { levels } from './levels'

export const THUY_SKILLS: readonly SkillDef[] = [
  {
    id: 'nguyetNha', name: 'Nguyệt Nha', description: 'Trăng khuyết băng, vỡ thành mảnh',
    sect: 'hanNguyet', behavior: 'projectile', tags: ['cham', 'tamXa'], price: 18, level3Effect: 'pierce',
    levels: levels({ damage: 13, cooldown: 1.3, radius: 30, count: 2, duration: 1 }, { count: 3 }),
  },
  {
    id: 'suongVuc', name: 'Sương Vực', description: 'Vùng chậm',
    sect: 'hanNguyet', behavior: 'zone', tags: ['cham', 'vung'], price: 20, level3Effect: 'poison',
    levels: levels({ damage: 6, cooldown: 3, radius: 100, count: 1, duration: 3 }, { radius: 130 }),
  },
  {
    id: 'bangTru', name: 'Băng Trụ', description: 'Cột băng',
    sect: 'hanNguyet', behavior: 'strike', tags: ['cham', 'vung'], price: 24, level3Effect: 'knockback',
    levels: levels({ damage: 24, cooldown: 2.4, radius: 50, count: 2, duration: 0 }, { count: 3 }),
  },
  {
    id: 'kiemVu', name: 'Kiếm Vũ', description: 'Kiếm khí tỏa tròn',
    sect: 'hanNguyet', behavior: 'nova', tags: ['tamXa'], price: 26, level3Effect: 'pierce',
    levels: levels({ damage: 18, cooldown: 2, radius: 150, count: 1, duration: 0 }, { radius: 185 }),
  },
  {
    id: 'noTrieu', name: 'Nộ Triều', description: 'Sóng đẩy lùi',
    sect: 'trieuAm', behavior: 'nova', tags: ['hutMau'], price: 18, level3Effect: 'slow',
    levels: levels({ damage: 13, cooldown: 1.7, radius: 120, count: 1, duration: 0 }, { radius: 150 }),
  },
  {
    id: 'oaLuu', name: 'Oa Lưu', description: 'Xoáy nước',
    sect: 'trieuAm', behavior: 'pull', tags: ['hutMau', 'vung'], price: 24, level3Effect: 'slow',
    levels: levels({ damage: 9, cooldown: 3.5, radius: 90, count: 1, duration: 2 }, { radius: 120 }),
  },
  {
    id: 'thuyTien', name: 'Thủy Tiên', description: 'Roi nước',
    sect: 'trieuAm', behavior: 'nova', tags: ['hutMau', 'canChien'], price: 20, level3Effect: 'knockback',
    levels: levels({ damage: 15, cooldown: 1.2, radius: 95, count: 1, duration: 0 }, { radius: 120 }),
  },
  {
    id: 'vuDan', name: 'Vũ Đạn', description: 'Giọt nước nảy',
    sect: 'trieuAm', behavior: 'chain', tags: ['nay', 'hutMau'], price: 22, level3Effect: 'slow',
    levels: levels({ damage: 12, cooldown: 1.4, radius: 160, count: 4, duration: 0 }, { count: 6 }),
  },
]

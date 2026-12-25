import type { GearDef, GearSlot, Rarity, Stats } from './types'

const PRICES: Record<Rarity, number> = { thuong: 60, quy: 180, hiem: 500 }

function piece(id: string, name: string, slot: GearSlot, rarity: Rarity, modifiers: Partial<Stats>): GearDef {
  return { id, name, slot, rarity, modifiers }
}

export const GEAR: readonly GearDef[] = [
  piece('canGoTao', 'Cán Gỗ Táo', 'weapon', 'thuong', { damage: 8 }),
  piece('dayQuanTay', 'Dây Quấn Tay', 'weapon', 'thuong', { attackSpeed: 8 }),
  piece('canSatNguoi', 'Cán Sắt Nguội', 'weapon', 'quy', { damage: 18 }),
  piece('chuongGioDong', 'Chuông Gió Đồng', 'weapon', 'quy', { attackSpeed: 14, range: 8 }),
  piece('canLongVan', 'Cán Long Văn', 'weapon', 'hiem', { damage: 26, crit: 0.06 }),

  piece('aoVaiTho', 'Áo Vải Thô', 'robe', 'thuong', { armor: 2 }),
  piece('aoBongDay', 'Áo Bông Dày', 'robe', 'thuong', { hp: 20 }),
  piece('giapDaTrau', 'Giáp Da Trâu', 'robe', 'quy', { armor: 5 }),
  piece('aoLotNhanSam', 'Áo Lót Nhân Sâm', 'robe', 'quy', { hp: 45 }),
  piece('giapVayDong', 'Giáp Vảy Đồng', 'robe', 'hiem', { armor: 7, hp: 35 }),

  piece('nonLaRong', 'Nón Lá Rộng', 'hat', 'thuong', { range: 8 }),
  piece('khanVan', 'Khăn Vấn', 'hat', 'thuong', { crit: 0.04 }),
  piece('nonNgamXa', 'Nón Ngắm Xa', 'hat', 'quy', { range: 18 }),
  piece('khanMatMeo', 'Khăn Mắt Mèo', 'hat', 'quy', { crit: 0.09 }),
  piece('muLongHac', 'Mũ Lông Hạc', 'hat', 'hiem', { crit: 0.1, range: 14 }),

  piece('giayCo', 'Giày Cỏ', 'boots', 'thuong', { speed: 10 }),
  piece('xaCapVai', 'Xà Cạp Vải', 'boots', 'thuong', { dashCooldown: -0.3 }),
  piece('giayDaDe', 'Giày Da Dê', 'boots', 'quy', { speed: 22 }),
  piece('longHacBuocGoi', 'Lông Hạc Buộc Gối', 'boots', 'quy', { dashCooldown: -0.8 }),
  piece('ungCuoiGio', 'Ủng Cưỡi Gió', 'boots', 'hiem', { speed: 24, dashCooldown: -0.7 }),

  piece('rangSoi', 'Răng Sói', 'charm', 'thuong', { leech: 0.005 }),
  piece('dongXuChiDo', 'Đồng Xu Chỉ Đỏ', 'charm', 'thuong', { luck: 10 }),
  piece('ngocHuyetDu', 'Ngọc Huyết Dụ', 'charm', 'quy', { leech: 0.009, hp: 15 }),
  piece('tuiThomCauMay', 'Túi Thơm Cầu May', 'charm', 'quy', { luck: 18, damage: 6 }),
  piece('ngocBoiSongNgu', 'Ngọc Bội Song Ngư', 'charm', 'hiem', { leech: 0.012, damage: 12 }),
]

const GEAR_BY_ID = new Map(GEAR.map((gear) => [gear.id, gear]))

export function gearById(id: string): GearDef {
  const gear = GEAR_BY_ID.get(id)
  if (!gear) throw new Error(`Unknown gear: ${id}`)
  return gear
}

export function gearPrice(rarity: Rarity): number {
  return PRICES[rarity]
}

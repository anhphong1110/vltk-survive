import type { ItemDef } from './types'

export const ITEMS: readonly ItemDef[] = [
  { id: 'boKhiHoan', name: 'Bổ Khí Hoàn', price: 45, modifiers: { hp: 20 } },
  { id: 'canhGungGia', name: 'Canh Gừng Già', price: 65, modifiers: { hp: 35 } },
  { id: 'aoVaiTho', name: 'Áo Vải Thô', price: 45, modifiers: { armor: 2 } },
  { id: 'hoTamKinh', name: 'Hộ Tâm Kính', price: 60, modifiers: { armor: 3, hp: 10 } },
  { id: 'daMaiSac', name: 'Đá Mài Sắc', price: 50, modifiers: { damage: 8 } },
  { id: 'huRuouNong', name: 'Hũ Rượu Nồng', price: 70, modifiers: { damage: 15 } },
  { id: 'theTreLuyenKhi', name: 'Thẻ Tre Luyện Khí', price: 75, modifiers: { damage: 10, range: 10 } },
  { id: 'baoTayGai', name: 'Bao Tay Gai', price: 55, modifiers: { damage: 5, crit: 0.03 } },
  { id: 'dayBuocCoTay', name: 'Dây Buộc Cổ Tay', price: 50, modifiers: { attackSpeed: 8 } },
  { id: 'chuongGioDong', name: 'Chuông Gió Đồng', price: 55, modifiers: { attackSpeed: 6, range: 6 } },
  { id: 'khuyenNgamXa', name: 'Khuyên Ngắm Xa', price: 45, modifiers: { range: 12 } },
  { id: 'giayCo', name: 'Giày Cỏ', price: 45, modifiers: { speed: 12 } },
  { id: 'xaCapDaDe', name: 'Xà Cạp Da Dê', price: 55, modifiers: { speed: 8, dashCooldown: -0.2 } },
  { id: 'longHac', name: 'Lông Hạc', price: 60, modifiers: { dashCooldown: -0.4 } },
  { id: 'ngocMatMeo', name: 'Ngọc Mắt Mèo', price: 60, modifiers: { crit: 0.06 } },
  { id: 'kimChamTamRuou', name: 'Kim Châm Tẩm Rượu', price: 55, modifiers: { crit: 0.04, attackSpeed: 4 } },
  { id: 'rangSoi', name: 'Răng Sói', price: 60, modifiers: { leech: 0.006 } },
  { id: 'ngocHuyetDu', name: 'Ngọc Huyết Dụ', price: 65, modifiers: { leech: 0.004, hp: 15 } },
  { id: 'dongXuChiDo', name: 'Đồng Xu Chỉ Đỏ', price: 45, modifiers: { luck: 10 } },
  { id: 'tuiThomCauMay', name: 'Túi Thơm Cầu May', price: 50, modifiers: { luck: 6, hp: 10 } },
]

const ITEMS_BY_ID = new Map(ITEMS.map((item) => [item.id, item]))

export function itemById(id: string): ItemDef {
  const item = ITEMS_BY_ID.get(id)
  if (!item) throw new Error(`Unknown item: ${id}`)
  return item
}

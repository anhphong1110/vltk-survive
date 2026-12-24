import type { ItemDef } from './types'

export const ITEMS: readonly ItemDef[] = [
  { id: 'boKhiHoan', name: 'Bổ Khí Hoàn', price: 18, modifiers: { hp: 20 } },
  { id: 'canhGungGia', name: 'Canh Gừng Già', price: 26, modifiers: { hp: 35 } },
  { id: 'aoVaiTho', name: 'Áo Vải Thô', price: 18, modifiers: { armor: 2 } },
  { id: 'hoTamKinh', name: 'Hộ Tâm Kính', price: 24, modifiers: { armor: 3, hp: 10 } },
  { id: 'daMaiSac', name: 'Đá Mài Sắc', price: 20, modifiers: { damage: 8 } },
  { id: 'huRuouNong', name: 'Hũ Rượu Nồng', price: 28, modifiers: { damage: 15 } },
  { id: 'theTreLuyenKhi', name: 'Thẻ Tre Luyện Khí', price: 30, modifiers: { damage: 10, range: 10 } },
  { id: 'baoTayGai', name: 'Bao Tay Gai', price: 22, modifiers: { damage: 5, crit: 0.03 } },
  { id: 'dayBuocCoTay', name: 'Dây Buộc Cổ Tay', price: 20, modifiers: { attackSpeed: 8 } },
  { id: 'chuongGioDong', name: 'Chuông Gió Đồng', price: 22, modifiers: { attackSpeed: 6, range: 6 } },
  { id: 'khuyenNgamXa', name: 'Khuyên Ngắm Xa', price: 18, modifiers: { range: 12 } },
  { id: 'giayCo', name: 'Giày Cỏ', price: 18, modifiers: { speed: 12 } },
  { id: 'xaCapDaDe', name: 'Xà Cạp Da Dê', price: 22, modifiers: { speed: 8, dashCooldown: -0.2 } },
  { id: 'longHac', name: 'Lông Hạc', price: 24, modifiers: { dashCooldown: -0.4 } },
  { id: 'ngocMatMeo', name: 'Ngọc Mắt Mèo', price: 24, modifiers: { crit: 0.06 } },
  { id: 'kimChamTamRuou', name: 'Kim Châm Tẩm Rượu', price: 22, modifiers: { crit: 0.04, attackSpeed: 4 } },
  { id: 'rangSoi', name: 'Răng Sói', price: 24, modifiers: { leech: 0.006 } },
  { id: 'ngocHuyetDu', name: 'Ngọc Huyết Dụ', price: 26, modifiers: { leech: 0.004, hp: 15 } },
  { id: 'dongXuChiDo', name: 'Đồng Xu Chỉ Đỏ', price: 18, modifiers: { luck: 10 } },
  { id: 'tuiThomCauMay', name: 'Túi Thơm Cầu May', price: 20, modifiers: { luck: 6, hp: 10 } },
]

const ITEMS_BY_ID = new Map(ITEMS.map((item) => [item.id, item]))

export function itemById(id: string): ItemDef {
  const item = ITEMS_BY_ID.get(id)
  if (!item) throw new Error(`Unknown item: ${id}`)
  return item
}

import type { BaseStats, CharacterDef, NeigongDef } from './types'

function stats(hp: number, armor: number, speed: number, range: number, attackSpeed: number): BaseStats {
  return { hp, armor, speed, range, attackSpeed }
}

export const NEIGONGS: readonly NeigongDef[] = [
  { id: 'phanDon', description: 'Phản 30% sát thương nhận vào' },
  { id: 'xaKich', description: 'Càng đứng xa càng đánh đau' },
  { id: 'docTichTu', description: 'Độc cộng dồn không giới hạn' },
  { id: 'thuNhanh', description: 'Thú gọi ra đánh nhanh hơn 30%' },
  { id: 'hanKich', description: 'Đánh quái đang chậm dễ chí mạng' },
  { id: 'hutMauKep', description: 'Hút máu gấp đôi' },
  { id: 'hoaBao', description: 'Quái đang cháy chết thì nổ' },
  { id: 'lieuMang', description: 'Càng ít máu càng đánh nhanh' },
  { id: 'loiNay', description: 'Chiêu nảy trúng thêm 3 mục tiêu' },
  { id: 'khienCat', description: 'Có khiên cát, tự hồi khi không trúng đòn' },
]

export const CHARACTERS: readonly CharacterDef[] = [
  { id: 'lucTranNhac', name: 'Lục Trấn Nhạc', description: 'Thợ rèn mang khiên chuông', sect: 'thietSon', starter: 'chanChungKich', base: stats(150, 5, 170, 100, 100), neigong: 'phanDon' },
  { id: 'toYen', name: 'Tô Yến', description: 'Người đưa thư', sect: 'phiVan', starter: 'hoiYenDao', base: stats(100, 2, 185, 130, 110), neigong: 'xaKich' },
  { id: 'macThanhDang', name: 'Mạc Thanh Đằng', description: 'Thầy thuốc', sect: 'thanhDang', starter: 'docVu', base: stats(95, 1, 165, 105, 95), neigong: 'docTichTu' },
  { id: 'aLinh', name: 'A Linh', description: 'Người gọi thú', sect: 'bachLinh', starter: 'goiBao', base: stats(90, 0, 170, 110, 100), neigong: 'thuNhanh' },
  { id: 'bachSuong', name: 'Bạch Sương', description: 'Kiếm khách', sect: 'hanNguyet', starter: 'nguyetNha', base: stats(105, 1, 175, 110, 110), neigong: 'hanKich' },
  { id: 'haiTrieu', name: 'Hải Triều', description: 'Ngư phủ', sect: 'trieuAm', starter: 'noTrieu', base: stats(110, 2, 160, 100, 95), neigong: 'hutMauKep' },
  { id: 'hongLac', name: 'Hồng Lạc', description: 'Thợ pháo hoa', sect: 'xichDiem', starter: 'phaoLoi', base: stats(85, 0, 170, 115, 95), neigong: 'hoaBao' },
  { id: 'doanLiet', name: 'Đoàn Liệt', description: 'Võ sĩ', sect: 'phanTam', starter: 'lietQuyen', base: stats(115, 1, 190, 95, 120), neigong: 'lieuMang' },
  { id: 'truongCo', name: 'Trương Cổ', description: 'Đạo sĩ mang trống đồng', sect: 'huyenLoi', starter: 'lienLoi', base: stats(95, 1, 165, 110, 100), neigong: 'loiNay' },
  { id: 'saMan', name: 'Sa Mạn', description: 'Người dẫn đường sa mạc', sect: 'hoangSa', starter: 'luuSa', base: stats(115, 3, 155, 100, 90), neigong: 'khienCat' },
]

const CHARACTERS_BY_ID = new Map<string, CharacterDef>(CHARACTERS.map((character) => [character.id, character]))

export function characterById(id: string): CharacterDef {
  const character = CHARACTERS_BY_ID.get(id)
  if (!character) throw new Error(`Unknown character: ${id}`)
  return character
}

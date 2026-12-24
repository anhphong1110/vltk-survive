import type { Element, SectDef, SectId } from './types'

export const SECTS: readonly SectDef[] = [
  { id: 'thietSon', name: 'Thiết Sơn Môn', element: 'kim' },
  { id: 'phiVan', name: 'Phi Vân Lâu', element: 'kim' },
  { id: 'thanhDang', name: 'Thanh Đằng Cốc', element: 'moc' },
  { id: 'bachLinh', name: 'Bách Linh Trại', element: 'moc' },
  { id: 'hanNguyet', name: 'Hàn Nguyệt Các', element: 'thuy' },
  { id: 'trieuAm', name: 'Triều Âm Đảo', element: 'thuy' },
  { id: 'xichDiem', name: 'Xích Diệm Trại', element: 'hoa' },
  { id: 'phanTam', name: 'Phần Tâm Đường', element: 'hoa' },
  { id: 'huyenLoi', name: 'Huyền Lôi Quán', element: 'tho' },
  { id: 'hoangSa', name: 'Hoàng Sa Bảo', element: 'tho' },
]

const ELEMENTS_BY_SECT = new Map(SECTS.map((sect) => [sect.id, sect.element]))

export function elementOfSect(id: SectId): Element {
  return ELEMENTS_BY_SECT.get(id)!
}

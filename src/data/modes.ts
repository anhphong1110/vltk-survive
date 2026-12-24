import type { ModeId } from './types'

export const MODES: Record<ModeId, { name: string; description: string }> = {
  chinhTong: { name: 'Chính Tông', description: 'Chỉ chiêu phái mình · có nội công và cộng hưởng' },
  dungHop: { name: 'Dung Hợp', description: 'Nửa phái mình, nửa phái khác · đủ mọi cơ chế' },
  loanVo: { name: 'Loạn Võ', description: 'Mọi chiêu như nhau · chỉ còn tương sinh' },
}

import type { TreeDef } from './types'

export const HUYEN_LOI_TREE: TreeDef = {
  sect: 'huyenLoi',
  lanes: { a: 'Phong', b: 'Phù' },
  nodes: {
    root: 'lienLoi',
    sharedBuff: 'tuLoi',
    skillA: 'loiTrong',
    buffA: 'trongTran',
    perkA: 'duAm',
    skillB: 'tranPhu',
    buffB: 'hoThanPhu',
    perkB: 'danLoi',
    ultimate: 'thienKiep',
  },
}

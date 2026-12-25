import type { RelicId } from '../../data/types'
import { bar, BONE, disc, GOLD, IRON, path, polygon, RED, type Draw } from './marks'

const tigerTally: Draw = (pen) => {
  polygon(pen, [1, 1, 9, 8, 15, 8, 23, 1, 21, 11, 24, 16, 16, 22, 8, 22, 0, 16, 3, 11], GOLD)
  polygon(pen, [6, 11, 10, 13, 6, 14], RED)
  polygon(pen, [18, 11, 14, 13, 18, 14], RED)
  polygon(pen, [9, 17, 15, 17, 12, 20], RED)
}

const redLantern: Draw = (pen) => {
  bar(pen, 12, 0.5, 12, 4, 1.4, IRON)
  bar(pen, 7, 4, 17, 4, 2, GOLD)
  path(pen, 'M7 5Q0 11 7 17L17 17Q24 11 17 5Z', RED)
  bar(pen, 7, 18, 17, 18, 2, GOLD)
  bar(pen, 9, 19, 7, 23.5, 1, BONE)
  bar(pen, 12, 19, 12, 23.5, 1, BONE)
  bar(pen, 15, 19, 17, 23.5, 1, BONE)
}

const brokenBlades: Draw = (pen) => {
  path(pen, 'M2 2Q18 5 19 18L14 19Q14 9 2 2Z', IRON)
  path(pen, 'M22 2Q6 5 5 18L10 19Q10 9 22 2Z', IRON)
  bar(pen, 14, 19, 21, 22, 3, RED)
  bar(pen, 10, 19, 3, 22, 3, RED)
}

const facelessMask: Draw = (pen) => {
  bar(pen, 7, 9, 1, 2, 2.2, RED)
  bar(pen, 17, 9, 23, 2, 2.2, RED)
  bar(pen, 7, 13, 1, 20, 2.2, RED)
  bar(pen, 17, 13, 23, 20, 2.2, RED)
  path(pen, 'M6 4Q12 0 18 4Q21 16 12 23Q3 16 6 4Z', BONE)
  disc(pen, 9, 11, 2.2, IRON, 1.1)
  disc(pen, 15, 11, 2.2, IRON, 1.1)
}

export const RELIC_ICONS: Record<RelicId, Draw> = {
  hoPhuHacLam: tigerTally,
  denHongCham: redLantern,
  songDaoKhuyet: brokenBlades,
  matNaVoDien: facelessMask,
}

import { arc, bar, BLUE, BONE, disc, GOLD, path, polygon, RED, ring, WOOD, type Draw } from './marks'

const drum: Draw = (pen) => {
  path(pen, 'M5 7Q3 14 5 20Q12 24 19 20Q21 14 19 7Z', RED)
  disc(pen, 12, 7, 7, BONE, 3.5)
  bar(pen, 6, 11, 18, 11, 1.4, GOLD)
  bar(pen, 6, 18, 18, 18, 1.4, GOLD)
  bar(pen, 9, 6, 2, 1, 2, WOOD)
  bar(pen, 15, 6, 22, 1, 2, WOOD)
}

const chainBolt: Draw = (pen) => {
  polygon(pen, [3, 6, 11, 8, 9, 12, 15, 12, 13, 16, 21, 18, 12, 20, 13, 16, 6, 15, 8, 11], GOLD)
  disc(pen, 4, 5, 3, BONE)
  disc(pen, 20, 19, 3, BONE)
}

const talisman: Draw = (pen) => {
  polygon(pen, [7, 2, 17, 2, 17, 22, 12, 18, 7, 22], GOLD)
  polygon(pen, [13, 5, 9, 11, 12, 11, 10, 16, 15, 9, 12, 9, 15, 5], RED)
}

const stormCloud: Draw = (pen) => {
  path(pen, 'M3 12Q1 6 7 6Q9 1 14 3Q20 2 19 7Q24 8 21 12Z', BLUE)
  polygon(pen, [11, 12, 17, 12, 13, 16, 16, 16, 8, 23, 11, 17, 8, 17], GOLD)
}

const gatheredThunder: Draw = (pen) => {
  polygon(pen, [13, 2, 5, 14, 11, 14, 8, 22, 19, 9, 13, 9, 17, 2], GOLD)
  polygon(pen, [2, 9, 5, 4, 8, 9], BONE)
  polygon(pen, [16, 20, 19, 15, 22, 20], BONE)
}

const warBanner: Draw = (pen) => {
  bar(pen, 5, 2, 5, 22, 2, WOOD)
  polygon(pen, [6, 3, 22, 4, 17, 9, 22, 15, 6, 14], RED)
  disc(pen, 12, 9, 3, GOLD)
}

const wardShield: Draw = (pen) => {
  path(pen, 'M2 2L7 5L12 1L17 5L22 2L21 12Q19 19 12 23Q5 19 3 12Z', BLUE)
  polygon(pen, [10, 6, 14, 6, 14, 10, 17, 10, 17, 13, 14, 13, 14, 18, 10, 18, 10, 13, 7, 13, 7, 10, 10, 10], GOLD)
}

const echoWaves: Draw = (pen) => {
  disc(pen, 5, 12, 3, GOLD)
  for (const radius of [7, 12, 17]) arc(pen, 4, 12, radius, radius - 2.6, -0.75, 1.5, GOLD)
}

const calledThunder: Draw = (pen) => {
  ring(pen, 12, 7, 5.5, 3, BLUE)
  polygon(pen, [10, 12, 14, 12, 8, 17, 11, 17, 3, 23, 5, 18, 3, 17], GOLD)
  polygon(pen, [10, 12, 14, 12, 21, 17, 19, 18, 21, 23, 13, 17, 16, 17], GOLD)
}

export const SKILL_ICONS: Record<string, Draw> = {
  lienLoi: chainBolt,
  loiTrong: drum,
  tranPhu: talisman,
  thienKiep: stormCloud,
  tuLoi: gatheredThunder,
  trongTran: warBanner,
  hoThanPhu: wardShield,
  duAm: echoWaves,
  danLoi: calledThunder,
}

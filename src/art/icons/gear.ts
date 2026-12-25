import { arc, bar, BLUE, BONE, BRONZE, CLOTH, disc, GOLD, GREEN, IRON, path, polygon, RED, ring, WOOD, type Draw } from './marks'

const appleHandle: Draw = (pen) => {
  bar(pen, 4, 21, 16, 9, 3.4, WOOD)
  disc(pen, 17, 7, 5, WOOD)
}

const handWrap: Draw = (pen) => {
  ring(pen, 11, 11, 9, 3.5, CLOTH)
  polygon(pen, [14, 17, 19, 15, 23, 23, 19, 20, 16, 23], RED)
}

const coldIron: Draw = (pen) => {
  bar(pen, 3, 22, 20, 3, 3.6, IRON)
  bar(pen, 5, 14, 12, 20, 2.6, IRON)
  disc(pen, 20, 4, 2.6, IRON)
}

const windChime: Draw = (pen) => {
  ring(pen, 12, 3.5, 2.5, 1, BRONZE)
  path(pen, 'M8 6L16 6Q17 13 21 16L3 16Q7 13 8 6Z', BRONZE)
  bar(pen, 12, 16, 12, 20, 1.4, WOOD)
  polygon(pen, [12, 18, 15, 21, 12, 23, 9, 21], GOLD)
}

const dragonStaff: Draw = (pen) => {
  path(pen, 'M3 21Q4 14 10 15Q15 16 14 11Q12 5 17 4L19 8Q17 8 18 12Q19 20 10 19Q7 19 6 23Z', GOLD)
  polygon(pen, [14, 6, 16, 1, 18, 4, 23, 3, 21, 7, 23, 10, 18, 10], GREEN)
}

const plainShirt: Draw = (pen) => {
  polygon(pen, [8, 3, 12, 7, 16, 3, 22, 7, 20, 12, 17, 11, 17, 21, 7, 21, 7, 11, 4, 12, 2, 7], CLOTH)
}

const paddedCoat: Draw = (pen) => {
  path(pen, 'M8 2Q12 5 16 2L19 4L23 18L19 19L17 10L17 22L7 22L7 10L5 19L1 18L5 4Z', BLUE)
  bar(pen, 12, 5, 12, 22, 1.2, BONE)
  for (const y of [11, 16]) bar(pen, 7.5, y, 16.5, y, 1.2, BONE)
}

const hideVest: Draw = (pen) => {
  path(pen, 'M5 2L9 2Q12 11 15 2L19 2Q17 9 20 12L18 22L6 22L4 12Q7 9 5 2Z', WOOD)
  bar(pen, 5, 17, 19, 17, 2, BRONZE)
}

const ginsengBib: Draw = (pen) => {
  polygon(pen, [12, 6, 22, 14, 12, 23, 2, 14], RED)
  bar(pen, 12, 7, 6, 1, 1.4, GOLD)
  bar(pen, 12, 7, 18, 1, 1.4, GOLD)
  disc(pen, 12, 14, 3, BONE)
}

const scaleArmour: Draw = (pen) => {
  polygon(
    pen,
    [1, 5, 8, 2, 12, 5, 16, 2, 23, 5, 23, 12, 18, 11, 19, 19, 16, 23, 14, 19, 12, 23, 10, 19, 8, 23, 5, 19, 6, 11, 1, 12],
    BRONZE,
  )
  disc(pen, 12, 11, 3.2, GOLD)
}

const wideStrawHat: Draw = (pen) => {
  polygon(pen, [12, 6, 23, 16, 1, 16], WOOD)
  disc(pen, 12, 16, 11, CLOTH, 2.2)
}

const turban: Draw = (pen) => {
  ring(pen, 12, 11, 10, 4, BLUE, 0.7)
  polygon(pen, [16, 16, 20, 14, 22, 23, 18, 20], BLUE)
}

const farsightHat: Draw = (pen) => {
  polygon(pen, [12, 1, 17, 19, 7, 19], CLOTH)
  disc(pen, 12, 19, 10, WOOD, 2)
  bar(pen, 9, 14, 15, 14, 2, RED)
}

const catEyeBand: Draw = (pen) => {
  polygon(pen, [2, 3, 9, 10, 15, 10, 22, 3, 22, 18, 12, 21, 2, 18], IRON)
  disc(pen, 8, 14.5, 2.4, GOLD, 1.6)
  disc(pen, 16, 14.5, 2.4, GOLD, 1.6)
}

const craneCrown: Draw = (pen) => {
  path(pen, 'M3 22Q2 13 9 13Q16 13 15 22Z', RED)
  path(pen, 'M9 14Q9 3 22 1Q19 4 21 5Q17 7 19 9Q15 10 16 12Q13 12 11 15Z', BONE)
  disc(pen, 9, 18, 2, GOLD)
}

const strawSandal: Draw = (pen) => {
  ring(pen, 12, 12, 11, 4, CLOTH, 0.62)
  bar(pen, 12, 5.5, 5, 12, 2, WOOD)
  bar(pen, 12, 5.5, 19, 12, 2, WOOD)
}

const legWraps: Draw = (pen) => {
  for (const x of [3, 14]) {
    polygon(pen, [x, 3, x + 7, 3, x + 6, 21, x + 1, 21], CLOTH)
    bar(pen, x + 0.5, 8, x + 6.5, 11, 1.6, RED)
    bar(pen, x + 0.8, 13, x + 6.2, 16, 1.6, RED)
  }
}

const hideBoot: Draw = (pen) => {
  path(pen, 'M7 2L15 2L15 13Q22 14 22 18L22 22L6 22Z', WOOD)
  bar(pen, 7, 6, 15, 6, 2, GOLD)
}

const featherKnee: Draw = (pen) => {
  path(pen, 'M21 1Q22 14 9 18L12 14L6 16L10 11L6 11Q12 2 21 1Z', BONE)
  bar(pen, 3, 23, 15, 8, 1.4, WOOD)
  bar(pen, 2, 17, 10, 21, 2.4, RED)
}

const windBoot: Draw = (pen) => {
  path(pen, 'M11 6L18 6L18 15Q23 16 23 19L23 22L10 22Z', BLUE)
  polygon(pen, [11, 13, 1, 2, 5, 9, 1, 9, 6, 13, 2, 14, 11, 17], BONE)
}

const wolfTooth: Draw = (pen) => {
  ring(pen, 9, 5, 4, 2, WOOD)
  path(pen, 'M7 8L17 8Q19 18 6 23Q11 17 7 8Z', BONE)
}

const luckyCoin: Draw = (pen) => {
  polygon(pen, [12, 1, 20, 4, 22, 11, 19, 17, 12, 19, 5, 17, 2, 11, 4, 4, 12, 1, 9, 7, 9, 13, 15, 13, 15, 7, 9, 7, 12, 1], GOLD)
  polygon(pen, [12, 18, 16, 23, 8, 23], RED)
}

const bloodJade: Draw = (pen) => {
  path(pen, 'M12 1Q21 13 19 17Q17 23 12 23Q7 23 5 17Q3 13 12 1Z', RED)
}

const scentPouch: Draw = (pen) => {
  polygon(pen, [6, 1, 12, 4, 18, 1, 14, 8, 10, 8], GREEN)
  path(pen, 'M10 8L14 8Q24 14 20 20Q18 23 12 23Q6 23 4 20Q0 14 10 8Z', GREEN)
  bar(pen, 8, 8.5, 16, 8.5, 2.4, GOLD)
}

const twinFish: Draw = (pen) => {
  arc(pen, 12, 12, 11, 5, Math.PI * 1.05, Math.PI * 0.8, BLUE)
  arc(pen, 12, 12, 11, 5, Math.PI * 0.05, Math.PI * 0.8, GOLD)
  polygon(pen, [2, 11, 8, 17, 1, 18], BLUE)
  polygon(pen, [22, 13, 16, 7, 23, 6], GOLD)
}

export const GEAR_ICONS: Record<string, Draw> = {
  canGoTao: appleHandle,
  dayQuanTay: handWrap,
  canSatNguoi: coldIron,
  chuongGioDong: windChime,
  canLongVan: dragonStaff,
  aoVaiTho: plainShirt,
  aoBongDay: paddedCoat,
  giapDaTrau: hideVest,
  aoLotNhanSam: ginsengBib,
  giapVayDong: scaleArmour,
  nonLaRong: wideStrawHat,
  khanVan: turban,
  nonNgamXa: farsightHat,
  khanMatMeo: catEyeBand,
  muLongHac: craneCrown,
  giayCo: strawSandal,
  xaCapVai: legWraps,
  giayDaDe: hideBoot,
  longHacBuocGoi: featherKnee,
  ungCuoiGio: windBoot,
  rangSoi: wolfTooth,
  dongXuChiDo: luckyCoin,
  ngocHuyetDu: bloodJade,
  tuiThomCauMay: scentPouch,
  ngocBoiSongNgu: twinFish,
}

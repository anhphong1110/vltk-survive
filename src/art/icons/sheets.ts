import type { Scene } from 'phaser'

const SHEETS = [
  {
    key: 'sheet:skills',
    file: 'skills.png',
    rows: [
      ['lienLoi', 'tuLoi', 'thienKiep'],
      ['loiTrong', 'trongTran', 'duAm'],
      ['tranPhu', 'hoThanPhu', 'danLoi'],
    ],
  },
  {
    key: 'sheet:gear',
    file: 'gear.png',
    rows: [
      ['canGoTao', 'dayQuanTay', 'canSatNguoi', 'chuongGioDong', 'canLongVan'],
      ['aoVaiTho', 'aoBongDay', 'giapDaTrau', 'aoLotNhanSam', 'giapVayDong'],
      ['nonLaRong', 'khanVan', 'nonNgamXa', 'khanMatMeo', 'muLongHac'],
      ['giayCo', 'xaCapVai', 'giayDaDe', 'longHacBuocGoi', 'ungCuoiGio'],
      ['rangSoi', 'dongXuChiDo', 'ngocHuyetDu', 'tuiThomCauMay', 'ngocBoiSongNgu'],
    ],
  },
]

const CELL = 96
const INSET = 1
const CORNER = 4

const CELLS = new Map(
  SHEETS.flatMap(({ key, rows }) =>
    rows.flatMap((ids, row) => ids.map((id, column) => [id, { key, x: column * CELL, y: row * CELL }] as const)),
  ),
)

export function loadIconSheets(scene: Scene): void {
  for (const { key, file } of SHEETS) scene.load.image(key, `${import.meta.env.BASE_URL}assets/icons/${file}`)
}

export function paintFromSheet(scene: Scene, context: CanvasRenderingContext2D, id: string, size: number): boolean {
  const cell = CELLS.get(id)
  if (!cell || !scene.textures.exists(cell.key)) return false
  const source = scene.textures.get(cell.key).getSourceImage() as CanvasImageSource
  const side = CELL - INSET * 2
  context.beginPath()
  context.roundRect(0, 0, size, size, CORNER)
  context.clip()
  context.drawImage(source, cell.x + INSET, cell.y + INSET, side, side, 0, 0, size, size)
  return true
}

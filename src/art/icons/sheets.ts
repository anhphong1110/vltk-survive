import type { Scene } from 'phaser'
import { GEAR } from '../../data/gear'
import { ICON_SHEET } from '../sheets'

const ICON_IDS: readonly string[] = [
  'lienLoi', 'tuLoi', 'thienKiep',
  'loiTrong', 'trongTran', 'duAm',
  'tranPhu', 'hoThanPhu', 'danLoi',
  ...GEAR.map(({ id }) => id),
  'hoPhuHacLam', 'denHongCham', 'songDaoKhuyet', 'matNaVoDien',
]

const CELL = 256
const COLUMNS = 7
const CORNER = 4

export function paintFromSheet(scene: Scene, context: CanvasRenderingContext2D, id: string, size: number): boolean {
  const index = ICON_IDS.indexOf(id)
  if (index < 0 || !scene.textures.exists(ICON_SHEET)) return false
  const source = scene.textures.get(ICON_SHEET).getSourceImage() as CanvasImageSource
  context.beginPath()
  context.roundRect(0, 0, size, size, CORNER)
  context.clip()
  context.drawImage(source, (index % COLUMNS) * CELL, Math.floor(index / COLUMNS) * CELL, CELL, CELL, 0, 0, size, size)
  return true
}

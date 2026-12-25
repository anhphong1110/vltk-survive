import { Scene } from 'phaser'
import { audio } from '../audio/engine'
import { gearById } from '../data/gear'
import { GEAR_SETS } from '../data/gearSets'
import { VIEW } from '../sim/world'
import { activatedText, collectedText, collectionRows, type CollectionRow } from '../view/collectionView'
import { applyDisplay } from '../view/display'
import { SLOT_NAMES } from '../view/gearText'
import { createMenu, type ButtonSpec, type Menu } from '../view/menu'
import { relicSlots, type RelicSlot } from '../view/milestonesView'
import { drawIcon, INK, THEME, panel, write } from '../view/theme'
import { sessionOf } from './sessionOf'

type Tab = 'gear' | 'relics'

const TABS: readonly { tab: Tab; label: string }[] = [
  { tab: 'gear', label: 'Bộ trang bị' },
  { tab: 'relics', label: 'Bảo vật' },
]
const SET_CARD = { left: 10, top: 66, w: 306, h: 252, pitch: 314 }
const PIECE = { top: 66, pitch: 36 }
const RELIC_CARD = { left: 10, top: 66, w: 306, h: 80, pitchX: 314, pitchY: 88 }

export class Collection extends Scene {
  private menu!: Menu
  private tab: Tab = 'gear'

  constructor() {
    super('Collection')
  }

  create(): void {
    applyDisplay(this)
    audio.playTrack('menu')
    this.cameras.main.setBackgroundColor(THEME.night)
    this.menu = createMenu(this, () => this.back())
    this.show('gear')
  }

  private back(): void {
    this.scene.start('Menu')
  }

  private show(tab: Tab): void {
    this.tab = tab
    for (const child of [...this.children.list]) child.destroy()
    write(this, 10, 9, 'Bộ Sưu Tập', { size: 16, color: INK.gold })
    write(this, VIEW.w - 10, 14, 'Dùng chung mọi nhân vật · chỉ để xem, không cấp sức mạnh', {
      color: INK.muted,
      originX: 1,
    })
    if (tab === 'gear') this.drawSets()
    else this.drawRelics()
    this.menu.show([...this.tabButtons(), this.backButton()])
  }

  private tabButtons(): ButtonSpec[] {
    return TABS.map(({ tab, label }, index) => ({
      id: `tab-${tab}`,
      box: { x: 10 + index * 138, y: 32, w: 130, h: 24 },
      label,
      selected: tab === this.tab,
      onPress: () => this.show(tab),
    }))
  }

  private backButton(): ButtonSpec {
    return { id: 'back', box: { x: 10, y: 328, w: 100, h: 26 }, label: 'Quay lại', onPress: () => this.back() }
  }

  private drawSets(): void {
    collectionRows(sessionOf(this).progress).forEach((row, index) => this.drawSet(row, SET_CARD.left + index * SET_CARD.pitch))
  }

  private drawSet(row: CollectionRow, left: number): void {
    const { top, w, h } = SET_CARD
    panel(this, { x: left, y: top, w, h }, row.firstCharacter ? THEME.gold : THEME.goldDim)
    write(this, left + 10, top + 6, row.name, { size: 13, color: INK.gold })
    write(this, left + 10, top + 26, collectedText(row), { color: row.missing.length === 0 ? INK.gold : INK.paper })
    write(this, left + 10, top + 42, activatedText(row), { color: row.firstCharacter ? INK.gold : INK.muted })
    const { pieceIds } = GEAR_SETS.find((set) => set.id === row.id)!
    pieceIds.forEach((id, index) => this.drawPiece(id, row.found.includes(id), left + 10, top + PIECE.top + index * PIECE.pitch))
  }

  private drawPiece(id: string, found: boolean, x: number, y: number): void {
    const { name, slot } = gearById(id)
    drawIcon(this, found ? id : 'lock', x + 14, y + 14, 28)
    write(this, x + 34, y + 2, name, { size: 11, color: found ? INK.paper : INK.muted })
    write(this, x + 34, y + 18, `${SLOT_NAMES[slot]} · ${found ? 'đã sưu tầm' : 'chưa có'}`, { color: INK.muted })
  }

  private drawRelics(): void {
    relicSlots(sessionOf(this).progress).forEach((slot, index) => this.drawRelic(slot, index))
  }

  private drawRelic({ id, owned, title, detail }: RelicSlot, index: number): void {
    const { left, top, w, h, pitchX, pitchY } = RELIC_CARD
    const x = left + (index % 2) * pitchX
    const y = top + Math.floor(index / 2) * pitchY
    panel(this, { x, y, w, h }, owned ? THEME.gold : THEME.goldDim)
    drawIcon(this, owned ? id : 'lock', x + 28, y + 28, 36)
    write(this, x + 54, y + 12, title, { size: 12, color: owned ? INK.gold : INK.muted })
    write(this, x + 54, y + 34, detail, { color: owned ? INK.paper : INK.muted, width: w - 62 })
  }
}

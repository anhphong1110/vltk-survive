import { Scene } from 'phaser'
import { audio } from '../audio/engine'
import { MODES } from '../data/modes'
import { RELICS } from '../data/relics'
import { MODE_IDS } from '../data/types'
import { createMenu } from '../view/menu'
import { applyDisplay } from '../view/display'
import { milestoneRows, relicSlots, winRows } from '../view/milestonesView'
import { drawIcon, INK, THEME, panel, write } from '../view/theme'
import { sessionOf } from './sessionOf'

const CONDITIONS = { x: 10, y: 34, w: 306, h: 230 }
const TABLE = { x: 324, y: 34, w: 306, h: 230 }
const RELIC_SLOT = { x: 10, y: 268, w: 152, h: 54, pitch: 156 }
const CONDITION_PITCH = 32
const ROW_PITCH = 20
const MODE_LEFT = TABLE.x + 132
const MODE_PITCH = 60

export class Milestones extends Scene {
  constructor() {
    super('Milestones')
  }

  create(): void {
    applyDisplay(this)
    audio.playTrack('menu')
    this.cameras.main.setBackgroundColor(THEME.night)
    write(this, 10, 9, 'Cột Mốc', { size: 16, color: INK.gold })
    this.drawConditions()
    this.drawWins()
    this.drawRelics()
    const back = () => this.scene.start('Menu')
    createMenu(this, back).show([{ id: 'back', box: { x: 10, y: 328, w: 100, h: 26 }, label: 'Quay lại', onPress: back }])
  }

  private drawConditions(): void {
    panel(this, CONDITIONS)
    const left = CONDITIONS.x + 8
    milestoneRows(sessionOf(this).progress).forEach((row, index) => {
      const top = CONDITIONS.y + 4 + index * CONDITION_PITCH
      write(this, left, top, row.name, { size: 11, color: row.unlocked ? INK.gold : INK.paper })
      write(this, CONDITIONS.x + CONDITIONS.w - 8, top + 1, row.status, {
        color: row.unlocked ? INK.gold : INK.muted,
        originX: 1,
      })
      write(this, left, top + 16, row.description, { color: INK.muted })
    })
  }

  private drawRelics(): void {
    const { x, y, w, h, pitch } = RELIC_SLOT
    relicSlots(sessionOf(this).progress).forEach((slot, index) => {
      const left = x + index * pitch
      panel(this, { x: left, y, w, h }, slot.owned ? THEME.gold : THEME.goldDim)
      const center = left + w / 2
      drawIcon(this, slot.owned ? RELICS[index].id : 'lock', left + 13, y + 11, 17)
      write(this, center, y + 4, slot.title, { color: slot.owned ? INK.gold : INK.muted, originX: 0.5 })
      write(this, center, y + 21, slot.detail, {
        color: slot.owned ? INK.paper : INK.muted,
        originX: 0.5,
        width: w - 8,
      })
    })
  }

  private drawWins(): void {
    panel(this, TABLE)
    const left = TABLE.x + 8
    write(this, left, TABLE.y + 6, 'Đã thắng', { color: INK.gold })
    MODE_IDS.forEach((mode, column) => {
      write(this, MODE_LEFT + column * MODE_PITCH + MODE_PITCH / 2, TABLE.y + 6, MODES[mode].name, {
        color: INK.gold,
        originX: 0.5,
      })
    })
    winRows(sessionOf(this).progress).forEach((row, index) => {
      const top = TABLE.y + 24 + index * ROW_PITCH
      write(this, left, top, row.name, { color: row.unlocked ? INK.paper : INK.muted })
      row.wins.forEach((won, column) => {
        write(this, MODE_LEFT + column * MODE_PITCH + MODE_PITCH / 2, top, won ? '✓' : '—', {
          color: won ? INK.gold : INK.muted,
          originX: 0.5,
        })
      })
    })
  }
}

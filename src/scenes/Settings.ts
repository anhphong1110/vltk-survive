import { Scene } from 'phaser'
import { audio } from '../audio/engine'
import { VIEW } from '../sim/world'
import { createMenu, type ButtonSpec, type Menu } from '../view/menu'
import { settingRows, type SettingRow } from '../view/settingsView'
import { INK, THEME, panel, write } from '../view/theme'
import { sessionOf } from './sessionOf'

const ROW = { left: 120, top: 70, w: 400, h: 40, pitch: 48 }
const CONTROL_LEFT = ROW.left + 290

export class Settings extends Scene {
  private menu!: Menu

  constructor() {
    super('Settings')
  }

  create(): void {
    audio.playTrack('menu')
    this.cameras.main.setBackgroundColor(THEME.night)
    this.menu = createMenu(this, () => this.scene.start('Menu'))
    this.render()
  }

  private render(): void {
    for (const child of [...this.children.list]) child.destroy()
    write(this, VIEW.w / 2, 36, 'Tùy chọn', { size: 22, color: INK.gold, originX: 0.5, originY: 0.5 })
    this.menu.show([
      ...settingRows(sessionOf(this).progress.settings).flatMap((row, index) => this.drawRow(row, index)),
      { id: 'back', box: { x: 220, y: 290, w: 200, h: 30 }, label: 'Quay lại', onPress: () => this.scene.start('Menu') },
    ])
  }

  private drawRow({ label, value, controls }: SettingRow, index: number): ButtonSpec[] {
    const y = ROW.top + index * ROW.pitch
    const middle = y + ROW.h / 2
    panel(this, { x: ROW.left, y, w: ROW.w, h: ROW.h })
    write(this, ROW.left + 12, middle, label, { size: 13, originY: 0.5 })
    write(this, ROW.left + 230, middle, value, { size: 13, color: INK.gold, originX: 0.5, originY: 0.5 })
    const width = 100 / controls.length - 4
    return controls.map((control, column) => ({
      id: control.id,
      box: { x: CONTROL_LEFT + column * (width + 4), y: y + 8, w: width, h: ROW.h - 16 },
      label: control.label,
      enabled: control.next !== null,
      onPress: () => {
        sessionOf(this).updateSettings(control.next!)
        audio.setVolume(control.next!)
        this.render()
      },
    }))
  }
}

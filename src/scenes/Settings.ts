import { Scene } from 'phaser'
import { audio } from '../audio/engine'
import { VIEW } from '../sim/world'
import { createMenu, type Menu } from '../view/menu'
import { applyDisplay } from '../view/display'
import { INK, THEME, write } from '../view/theme'
import { settingButtons } from './settingButtons'

export class Settings extends Scene {
  private menu!: Menu

  constructor() {
    super('Settings')
  }

  create(): void {
    applyDisplay(this)
    audio.playTrack('menu')
    this.cameras.main.setBackgroundColor(THEME.night)
    this.menu = createMenu(this, () => this.scene.start('Menu'))
    this.render()
  }

  private render(): void {
    for (const child of [...this.children.list]) child.destroy()
    write(this, VIEW.w / 2, 36, 'Tùy chọn', { size: 22, color: INK.gold, originX: 0.5, originY: 0.5 })
    this.menu.show([
      ...settingButtons(this, () => this.render()),
      { id: 'back', box: { x: 220, y: 290, w: 200, h: 30 }, label: 'Quay lại', onPress: () => this.scene.start('Menu') },
    ])
  }
}

import { Scene } from 'phaser'
import { MODES } from '../data/modes'
import { MODE_IDS } from '../data/types'
import { createMenu } from '../view/menu'
import { INK, THEME, write } from '../view/theme'
import { VIEW } from '../sim/world'

export class Menu extends Scene {
  constructor() {
    super('Menu')
  }

  create(): void {
    this.cameras.main.setBackgroundColor(THEME.night)
    write(this, VIEW.w / 2, 62, 'Độc Bộ Giang Hồ', { size: 36, color: INK.gold, originX: 0.5, originY: 0.5 })
    this.add.rectangle(VIEW.w / 2, 92, 220, 2, THEME.gold)
    write(this, VIEW.w / 2, 114, 'Chọn chế độ', { size: 13, originX: 0.5, originY: 0.5 })
    write(this, VIEW.w / 2, 336, 'Mũi tên hoặc Tab để chọn · Enter hoặc bấm chuột để vào', {
      color: INK.muted,
      originX: 0.5,
      originY: 0.5,
    })
    createMenu(this).show(
      MODE_IDS.map((mode, index) => ({
        id: mode,
        box: { x: 140, y: 136 + index * 60, w: 360, h: 50 },
        label: MODES[mode].name,
        detail: MODES[mode].description,
        size: 15,
        onPress: () => this.scene.start('Select', { mode }),
      })),
    )
  }
}

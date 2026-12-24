import { Scene } from 'phaser'
import { audio } from '../audio/engine'
import { MODES } from '../data/modes'
import { MODE_IDS } from '../data/types'
import { createMenu } from '../view/menu'
import { recordText } from '../view/selectView'
import { INK, THEME, write } from '../view/theme'
import { VIEW } from '../sim/world'
import { sessionOf } from './sessionOf'

export class Menu extends Scene {
  constructor() {
    super('Menu')
  }

  create(): void {
    audio.playTrack('menu')
    this.cameras.main.setBackgroundColor(THEME.night)
    write(this, VIEW.w / 2, 62, 'Độc Bộ Giang Hồ', { size: 36, color: INK.gold, originX: 0.5, originY: 0.5 })
    this.add.rectangle(VIEW.w / 2, 92, 220, 2, THEME.gold)
    write(this, VIEW.w / 2, 114, 'Chọn chế độ', { size: 13, originX: 0.5, originY: 0.5 })
    write(this, VIEW.w / 2, 336, 'Mũi tên hoặc Tab để chọn · Enter hoặc bấm chuột để vào', {
      color: INK.muted,
      originX: 0.5,
      originY: 0.5,
    })
    const { bestWave } = sessionOf(this).progress
    MODE_IDS.forEach((mode, index) => write(this, 508, 154 + index * 54, recordText(bestWave[mode]), { color: INK.gold, originY: 0.5 }))
    createMenu(this).show([
      ...MODE_IDS.map((mode, index) => ({
        id: mode,
        box: { x: 140, y: 130 + index * 54, w: 360, h: 48 },
        label: MODES[mode].name,
        detail: MODES[mode].description,
        size: 15,
        onPress: () => this.scene.start('Select', { mode }),
      })),
      { id: 'milestones', box: { x: 140, y: 294, w: 177, h: 28 }, label: 'Cột Mốc', onPress: () => this.scene.start('Milestones') },
      { id: 'settings', box: { x: 323, y: 294, w: 177, h: 28 }, label: 'Tùy chọn', onPress: () => this.scene.start('Settings') },
    ])
  }
}

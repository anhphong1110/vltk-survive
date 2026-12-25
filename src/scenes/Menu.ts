import { Scene } from 'phaser'
import { audio } from '../audio/engine'
import { MODES } from '../data/modes'
import { STAGE } from '../data/stage'
import { MODE_IDS } from '../data/types'
import { startTraining } from '../sim/run'
import { createMenu } from '../view/menu'
import { recordText } from '../view/selectView'
import { INK, THEME, write } from '../view/theme'
import { VIEW } from '../sim/world'
import { sessionOf } from './sessionOf'
import { applyDisplay } from '../view/display'

export class Menu extends Scene {
  constructor() {
    super('Menu')
  }

  create(): void {
    applyDisplay(this)
    audio.playTrack('menu')
    this.cameras.main.setBackgroundColor(THEME.night)
    write(this, VIEW.w / 2, 62, 'Võ Nhân', { size: 36, color: INK.gold, originX: 0.5, originY: 0.5 })
    this.add.rectangle(VIEW.w / 2, 92, 220, 2, THEME.gold)
    write(this, VIEW.w / 2, 114, 'Chọn chế độ', { size: 13, originX: 0.5, originY: 0.5 })
    write(this, VIEW.w / 2, 336, 'Mũi tên hoặc Tab để chọn · Enter hoặc bấm chuột để vào', {
      color: INK.muted,
      originX: 0.5,
      originY: 0.5,
    })
    const { bestWave } = sessionOf(this).progress
    STAGE.modes.forEach((mode) => {
      const y = 154 + MODE_IDS.indexOf(mode) * 54
      write(this, 508, y, recordText(bestWave[mode]), { color: INK.gold, originY: 0.5 })
    })
    createMenu(this).show([
      ...MODE_IDS.map((mode, index) => {
        const playable = STAGE.modes.includes(mode)
        return {
          id: mode,
          box: { x: 140, y: 130 + index * 54, w: 360, h: 48 },
          label: MODES[mode].name,
          detail: playable ? MODES[mode].description : 'Có ở chặng sau',
          size: 15,
          enabled: playable,
          onPress: () => this.scene.start('Select', { mode }),
        }
      }),
      { id: 'training', box: { x: 140, y: 294, w: 87, h: 28 }, label: 'Sân tập', onPress: () => this.train() },
      { id: 'milestones', box: { x: 231, y: 294, w: 87, h: 28 }, label: 'Cột Mốc', onPress: () => this.scene.start('Milestones') },
      { id: 'collection', box: { x: 322, y: 294, w: 87, h: 28 }, label: 'Bộ Sưu Tập', onPress: () => this.scene.start('Collection') },
      { id: 'settings', box: { x: 413, y: 294, w: 87, h: 28 }, label: 'Tùy chọn', onPress: () => this.scene.start('Settings') },
    ])
  }

  private train(): void {
    this.scene.start('Battle', { run: startTraining(STAGE.characters[0], Date.now() >>> 0) })
  }
}

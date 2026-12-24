import { Scene } from 'phaser'
import { audio } from '../audio/engine'
import { characterById } from '../data/characters'
import { MODES } from '../data/modes'
import { FINAL_WAVE, type Run } from '../sim/run'
import { VIEW } from '../sim/world'
import { createMenu } from '../view/menu'
import { INK, THEME, write } from '../view/theme'
import { freshRun } from './freshRun'

export class Result extends Scene {
  private run!: Run

  constructor() {
    super('Result')
  }

  init({ run }: { run: Run }): void {
    this.run = run
  }

  create(): void {
    const { phase, characterId, mode, wave, coins } = this.run
    const center = { originX: 0.5, originY: 0.5 }
    audio.playTrack('menu')
    this.cameras.main.setBackgroundColor(THEME.night)
    write(this, VIEW.w / 2, 80, phase === 'won' ? 'Độc bộ giang hồ!' : 'Bại trận', { ...center, size: 32, color: INK.gold })
    write(this, VIEW.w / 2, 130, `${characterById(characterId).name} · ${MODES[mode].name}`, { ...center, size: 15 })
    write(this, VIEW.w / 2, 160, phase === 'won' ? `Đã phá đảo cả ${FINAL_WAVE} màn` : `Gục ngã ở màn ${wave}/${FINAL_WAVE}`, {
      ...center,
      size: 13,
    })
    write(this, VIEW.w / 2, 184, `Bạc còn lại: ${coins}`, { ...center, size: 13, color: INK.muted })
    const menu = () => this.scene.start('Menu')
    createMenu(this, menu).show([
      {
        id: 'again',
        box: { x: 220, y: 230, w: 200, h: 32 },
        label: 'Chơi lại',
        size: 14,
        onPress: () => this.scene.start('Battle', { run: freshRun(characterId, mode) }),
      },
      { id: 'menu', box: { x: 220, y: 270, w: 200, h: 32 }, label: 'Về menu', size: 14, onPress: menu },
    ])
  }
}

import { Scene } from 'phaser'
import { audio } from '../audio/engine'
import { characterById } from '../data/characters'
import { MODES } from '../data/modes'
import { STAGE } from '../data/stage'
import { FINAL_WAVE, type Run } from '../sim/run'
import { VIEW } from '../sim/world'
import { createMenu } from '../view/menu'
import { applyDisplay } from '../view/display'
import { INK, THEME, write } from '../view/theme'
import { freshRun } from './freshRun'

type FinishedRun = Run & { phase: 'won' | 'lost' | 'stageEnd' }

const TITLES: Record<FinishedRun['phase'], string> = {
  won: 'Võ nhân bất bại!',
  lost: 'Bại trận',
  stageEnd: 'Hết bản chơi thử',
}

export class Result extends Scene {
  private run!: FinishedRun
  private fromBattle = false

  constructor() {
    super('Result')
  }

  init({ run, fromBattle = false }: { run: FinishedRun; fromBattle?: boolean }): void {
    this.run = run
    this.fromBattle = fromBattle
  }

  create(): void {
    const { phase, characterId, mode, wave, gold, carriedRelic } = this.run
    const center = { originX: 0.5, originY: 0.5 }
    const summary = {
      won: `Đã phá đảo cả ${FINAL_WAVE} màn`,
      lost: `Gục ngã ở màn ${wave}/${STAGE.lastWave}`,
      stageEnd: `Đã qua ${wave} màn đầu`,
    }
    applyDisplay(this)
    audio.playTrack('menu')
    this.cameras.main.setBackgroundColor(THEME.night)
    write(this, VIEW.w / 2, 80, TITLES[phase], { ...center, size: 32, color: INK.gold })
    write(this, VIEW.w / 2, 130, `${characterById(characterId).name} · ${MODES[mode].name}`, { ...center, size: 15 })
    write(this, VIEW.w / 2, 160, summary[phase], { ...center, size: 13 })
    write(this, VIEW.w / 2, 184, `Vàng còn lại: ${gold}`, { ...center, size: 13, color: INK.muted })
    const menu = () => this.scene.start('Menu')
    createMenu(this, menu, this.fromBattle).show([
      {
        id: 'again',
        box: { x: 220, y: 230, w: 200, h: 32 },
        label: 'Chơi lại',
        size: 14,
        onPress: () => this.scene.start('Battle', { run: freshRun(characterId, mode, carriedRelic) }),
      },
      { id: 'menu', box: { x: 220, y: 270, w: 200, h: 32 }, label: 'Về menu', size: 14, onPress: menu },
    ])
  }
}

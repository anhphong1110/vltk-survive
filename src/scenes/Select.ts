import { Scene, type GameObjects } from 'phaser'
import { MODES } from '../data/modes'
import { STARTING_CHARACTERS } from '../data/milestones'
import type { ModeId } from '../data/types'
import { createMenu, type ButtonSpec } from '../view/menu'
import { characterCards, type CharacterCard } from '../view/selectView'
import { INK, THEME, elementTextColor, panel, write } from '../view/theme'
import { freshRun } from './freshRun'

const DETAILS = { x: 378, y: 34, w: 252, h: 318 }

export class Select extends Scene {
  private mode!: ModeId
  private unlocked!: readonly string[]
  private details: GameObjects.GameObject[] = []

  constructor() {
    super('Select')
  }

  init({ mode, unlocked = STARTING_CHARACTERS }: { mode: ModeId; unlocked?: readonly string[] }): void {
    this.mode = mode
    this.unlocked = unlocked
    this.details = []
  }

  create(): void {
    this.cameras.main.setBackgroundColor(THEME.night)
    write(this, 10, 9, `Chọn nhân vật · ${MODES[this.mode].name}`, { size: 16, color: INK.gold })
    panel(this, DETAILS)
    const back = () => this.scene.start('Menu')
    const cards = characterCards(this.mode, this.unlocked).map((card, index) => this.cardButton(card, index))
    createMenu(this, back).show([
      ...cards,
      { id: 'back', box: { x: 10, y: 326, w: 100, h: 26 }, label: 'Quay lại', onPress: back },
    ])
  }

  private cardButton(card: CharacterCard, index: number): ButtonSpec {
    return {
      id: card.id,
      box: { x: 10 + (index % 2) * 182, y: 34 + Math.floor(index / 2) * 58, w: 178, h: 54 },
      label: card.name,
      detail: card.unlocked ? card.sect : `Khóa: ${card.unlock}`,
      size: 13,
      enabled: card.unlocked,
      onPress: () => this.scene.start('Battle', { run: freshRun(card.id, this.mode) }),
      onFocus: () => this.showDetails(card),
    }
  }

  private showDetails(card: CharacterCard): void {
    for (const object of this.details) object.destroy()
    const left = DETAILS.x + 10
    const width = DETAILS.w - 20
    const elementColor = elementTextColor(card.sectId)
    this.details = [
      write(this, left, 42, card.name, { size: 18, color: INK.gold }),
      write(this, left, 66, card.description, { color: INK.muted, width }),
      write(this, left, 84, card.sect, { size: 12, color: elementColor }),
      write(this, left, 108, 'Nội công', { color: INK.gold }),
      write(this, left, 123, card.neigong, { width }),
      write(this, left, 160, 'Chỉ số gốc', { color: INK.gold }),
      ...card.stats.map((stat, index) => write(this, left + (index % 2) * 120, 175 + Math.floor(index / 2) * 16, stat)),
      write(this, left, 232, 'Chiêu khởi đầu', { color: INK.gold }),
      write(this, left, 247, card.starter),
      write(this, left, 274, 'Điều kiện mở', { color: INK.gold }),
      write(this, left, 289, card.unlock, { width }),
      write(this, left, 326, card.unlocked ? 'Enter hoặc bấm chuột để vào trận' : 'Chưa mở khóa', { color: INK.muted }),
    ]
  }
}

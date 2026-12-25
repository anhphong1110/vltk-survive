import { Scene, type GameObjects } from 'phaser'
import { audio } from '../audio/engine'
import { BAKE_SCALE } from '../art/figures/bake'
import { frameKey } from '../art/figures/types'
import { characterById } from '../data/characters'
import { MODES } from '../data/modes'
import type { ModeId, RelicId } from '../data/types'
import { createMenu, type ButtonSpec } from '../view/menu'
import { applyDisplay } from '../view/display'
import { cardDetail, playableCards, recordText, relicChoices, type CharacterCard } from '../view/selectView'
import { bakeHero } from '../view/sprites'
import { INK, TEXT, THEME, elementTextColor, panel, write } from '../view/theme'
import { freshRun } from './freshRun'
import { sessionOf } from './sessionOf'

const DETAILS = { x: 378, y: 34, w: 252, h: 318 }
const PORTRAIT = { x: 590, y: 34, scale: 1.25, lockedTint: 0x6a6470, lockedAlpha: 0.6 }
const BESIDE_PORTRAIT = 165
const CARD_PITCH = 49
const RELICS_PER_ROW = 3

export class Select extends Scene {
  private mode!: ModeId
  private relic: RelicId | null = null
  private focusId?: string
  private details: GameObjects.GameObject[] = []

  constructor() {
    super('Select')
  }

  init({ mode, relic = null, focusId }: { mode: ModeId; relic?: RelicId | null; focusId?: string }): void {
    this.mode = mode
    this.relic = relic
    this.focusId = focusId
    this.details = []
  }

  create(): void {
    applyDisplay(this)
    audio.playTrack('menu')
    this.cameras.main.setBackgroundColor(THEME.night)
    write(this, 10, 9, `Chọn nhân vật · ${MODES[this.mode].name}`, { size: 16, color: INK.gold })
    panel(this, DETAILS)
    const back = () => this.scene.start('Menu')
    const { unlocked, bestWave } = sessionOf(this).progress
    write(this, 630, 12, recordText(bestWave[this.mode]), { color: INK.gold, originX: 1 })
    const roster = playableCards(this.mode, unlocked)
    for (const card of roster) bakeHero(this, characterById(card.id))
    const cards = roster.map((card, index) => this.cardButton(card, index))
    if (roster.length > 0) this.showDetails(roster[0])
    createMenu(this, back).show(
      [...cards, ...this.relicButtons(), { id: 'back', box: { x: 10, y: 330, w: 100, h: 26 }, label: 'Quay lại', onPress: back }],
      this.focusId,
    )
  }

  private relicButtons(): ButtonSpec[] {
    write(this, 10, 285, 'Bảo vật', { color: INK.gold })
    return relicChoices(sessionOf(this).progress.relics).map(({ relic, label }, index) => {
      const id = `relic-${relic}`
      return {
        id,
        box: { x: 52 + (index % RELICS_PER_ROW) * 108, y: 280 + Math.floor(index / RELICS_PER_ROW) * 25, w: 104, h: 21 },
        label: relic === this.relic ? `✓ ${label}` : label,
        size: TEXT.body,
        selected: relic === this.relic,
        onPress: () => this.scene.restart({ mode: this.mode, relic, focusId: id }),
      }
    })
  }

  private cardButton(card: CharacterCard, index: number): ButtonSpec {
    return {
      id: card.id,
      box: { x: 10 + (index % 2) * 182, y: 34 + Math.floor(index / 2) * CARD_PITCH, w: 178, h: 46 },
      label: card.name,
      detail: cardDetail(card),
      size: 13,
      enabled: card.unlocked,
      onPress: () => this.scene.start('Battle', { run: freshRun(card.id, this.mode, this.relic) }),
      onFocus: () => this.showDetails(card),
    }
  }

  private portrait({ id, unlocked }: CharacterCard): GameObjects.Image {
    const { x, y, scale, lockedTint, lockedAlpha } = PORTRAIT
    const image = this.add.image(x, y, id, frameKey('idle', 'front', 0)).setOrigin(0.5, 0).setScale(scale / BAKE_SCALE)
    return unlocked ? image : image.setTint(lockedTint).setAlpha(lockedAlpha)
  }

  private showDetails(card: CharacterCard): void {
    for (const object of this.details) object.destroy()
    const left = DETAILS.x + 10
    const width = DETAILS.w - 20
    const elementColor = elementTextColor(card.sectId)
    this.details = [
      write(this, left, 42, card.name, { size: 16, color: INK.gold }),
      write(this, left, 66, card.description, { color: INK.muted, width: BESIDE_PORTRAIT }),
      write(this, left, 84, card.sect, { size: 12, color: elementColor, width: BESIDE_PORTRAIT }),
      this.portrait(card),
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

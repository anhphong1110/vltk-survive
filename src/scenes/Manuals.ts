import { Scene } from 'phaser'
import { audio } from '../audio/engine'
import { manualById, type ManualDef, type ManualId } from '../data/manuals'
import type { SlotId } from '../data/trees/types'
import { chooseManual, type Run } from '../sim/run'
import { applyDisplay } from '../view/display'
import type { Box } from '../view/focus'
import { createMenu, type ButtonSpec } from '../view/menu'
import { INK, TEXT, THEME, write } from '../view/theme'
import { openOverlay } from './overlay'
import { restFooter } from './restFooter'

const CARD = { y: 62, w: 200, h: 250, gap: 10 }

export class Manuals extends Scene {
  private run!: Run
  private slot?: SlotId
  private fromBattle = false

  constructor() {
    super('Manuals')
  }

  init({ run, slot, fromBattle = false }: { run: Run; slot?: SlotId; fromBattle?: boolean }): void {
    this.run = run
    this.slot = slot
    this.fromBattle = fromBattle
  }

  create(): void {
    applyDisplay(this)
    audio.playTrack('menu')
    this.cameras.main.setBackgroundColor(THEME.night)
    write(this, 320, 12, `Chọn bí kíp · sau màn ${this.run.wave}`, { size: TEXT.heading, color: INK.gold, originX: 0.5 })
    write(this, 320, 36, 'Chọn một, không tốn vàng, giữ đến hết lượt.', { color: INK.muted, originX: 0.5 })
    const menu = createMenu(this, () => openOverlay(this, 'RunMenu', { run: this.run }), this.fromBattle, { guardKeys: true })
    menu.show([...this.cards(), ...restFooter(this, this.run, this.slot)], 'manual-0')
  }

  private cards(): ButtonSpec[] {
    const offer = this.run.manualOffer
    const left = 320 - (offer.length * CARD.w + (offer.length - 1) * CARD.gap) / 2
    return offer.map((id, index) => {
      const manual = manualById(id)
      const box = { x: left + index * (CARD.w + CARD.gap), y: CARD.y, w: CARD.w, h: CARD.h }
      return { id: `manual-${index}`, box, label: manual.name, face: card(manual), onPress: () => this.choose(id) }
    })
  }

  private choose(id: ManualId): void {
    const run = chooseManual(this.run, id)
    if (run) this.scene.start('Arts', { run, slot: this.slot, focusId: 'next' })
  }
}

function card({ name, effect, condition }: ManualDef): (scene: Scene, box: Box) => void {
  return (scene, { x, y, w, h }) => {
    const center = x + w / 2
    const width = w - 16
    write(scene, center, y + 12, name, { size: TEXT.heading, color: INK.gold, originX: 0.5, width })
    write(scene, x + 8, y + 60, effect, { size: TEXT.body, width })
    write(scene, x + 8, y + h - 54, 'Điều kiện', { color: INK.gold })
    write(scene, x + 8, y + h - 38, condition, { color: INK.muted, width })
  }
}

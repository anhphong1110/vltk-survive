import { Scene } from 'phaser'
import { VIEW } from '../sim/world'
import type { Run } from '../sim/run'
import { applyDisplay } from '../view/display'
import { gearPreview, type GearPreview as Preview, type PreviewSet, type Tone } from '../view/gearPreviewView'
import { createMenu } from '../view/menu'
import { INK, THEME, panel, write } from '../view/theme'
import { closeOverlay } from './overlay'

const TONE_INKS: Record<Tone, string> = { gain: '#8fe08f', loss: '#ff8a70', same: INK.paper, off: INK.muted }
const SLOT_ROWS = { top: 32, pitch: 38, width: 380 }
const SETS = { x: 404, top: 32, pitch: 128, width: 224, tierTop: 16, tierPitch: 27 }
const STATS = { x: 16, top: 244, pitch: 14, columnWidth: 190 }

export class GearPreview extends Scene {
  private from!: string
  private run!: Run
  private index!: number

  constructor() {
    super('GearPreview')
  }

  init({ from, run, index }: { from: string; run: Run; index: number }): void {
    this.from = from
    this.run = run
    this.index = index
  }

  create(): void {
    applyDisplay(this)
    this.add.rectangle(0, 0, VIEW.w, VIEW.h, THEME.night).setOrigin(0)
    panel(this, { x: 6, y: 6, w: 628, h: 348 }, THEME.gold)
    this.draw(gearPreview(this.run, this.index))
    const close = () => closeOverlay(this, this.from)
    createMenu(this, close).show([{ id: 'close', box: { x: 260, y: 322, w: 120, h: 26 }, label: 'Đóng (Esc)', onPress: close }])
  }

  private draw({ title, slots, sets, stats }: Preview): void {
    write(this, 16, 12, title, { size: 13, color: INK.gold })
    slots.forEach(({ item, line, tone }, index) => {
      const y = SLOT_ROWS.top + index * SLOT_ROWS.pitch
      write(this, 16, y, item, { width: SLOT_ROWS.width })
      write(this, 16, y + 13, line, { color: TONE_INKS[tone], width: SLOT_ROWS.width })
    })
    sets.forEach((set, index) => this.drawSet(set, SETS.top + index * SETS.pitch))
    write(this, STATS.x, STATS.top - 16, stats.length ? 'Chỉ số sau khi mua' : 'Chỉ số không đổi', { color: INK.gold })
    stats.forEach((line, index) => {
      const x = STATS.x + (index % 2) * STATS.columnWidth
      write(this, x, STATS.top + Math.floor(index / 2) * STATS.pitch, line)
    })
  }

  private drawSet({ title, tiers }: PreviewSet, top: number): void {
    write(this, SETS.x, top, title, { size: 11, color: INK.gold })
    tiers.forEach(({ text, tone }, index) => {
      write(this, SETS.x, top + SETS.tierTop + index * SETS.tierPitch, text, { color: TONE_INKS[tone], width: SETS.width })
    })
  }
}

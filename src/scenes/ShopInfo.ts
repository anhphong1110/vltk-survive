import { Scene } from 'phaser'
import { VIEW } from '../sim/world'
import { createMenu } from '../view/menu'
import { applyDisplay } from '../view/display'
import { shopInfoView, type ShopInfoView } from '../view/shopInfoView'
import type { ActiveSet } from '../view/gearText'
import { drawIcon, INK, THEME, panel, write } from '../view/theme'
import type { Run } from '../sim/run'
import { closeOverlay } from './overlay'

export class ShopInfo extends Scene {
  private from!: string
  private run!: Run

  constructor() {
    super('ShopInfo')
  }

  init({ from, run }: { from: string; run: Run }): void {
    this.from = from
    this.run = run
  }

  create(): void {
    applyDisplay(this)
    this.add.rectangle(0, 0, VIEW.w, VIEW.h, THEME.night).setOrigin(0)
    panel(this, { x: 6, y: 6, w: 628, h: 348 }, THEME.gold)
    this.draw(shopInfoView(this.run))
    const close = () => closeOverlay(this, this.from)
    createMenu(this, close).show([{ id: 'close', box: { x: 260, y: 322, w: 120, h: 26 }, label: 'Đóng (Esc)', onPress: close }])
  }

  private heading(x: number, y: number, text: string): void {
    write(this, x, y, text, { size: 13, color: INK.gold })
  }

  private draw({ stats, relics, manuals, resonance, sets, counter }: ShopInfoView): void {
    this.heading(20, 16, 'Chỉ số')
    stats.forEach((line, index) => write(this, 20, 38 + index * 19, line))
    this.heading(210, 16, 'Bảo vật')
    this.list(210, 38, relics, 'Chưa có bảo vật', 20)
    this.run.relics.forEach((id, index) => drawIcon(this, id, 218, 44 + index * 19, 16))
    this.heading(440, 16, 'Bí kíp')
    this.list(440, 38, manuals, 'Chưa có bí kíp')
    this.drawSets(sets)
    this.heading(210, 140, 'Cộng hưởng · 10/20/30: +10/25/50%')
    this.list(210, 162, resonance, '')
    this.heading(20, 246, 'Tương khắc')
    counter.forEach((line, index) => write(this, 20, 268 + index * 19, line))
  }

  private drawSets(sets: ActiveSet[]): void {
    this.heading(454, 84, 'Bộ đồ')
    let top = 104
    if (sets.length === 0) write(this, 454, top, 'Chưa mặc món bộ nào', { color: INK.muted })
    for (const { title, tiers } of sets) {
      write(this, 454, top, title)
      tiers.forEach((tier, index) => write(this, 454, top + 14 + index * 26, tier, { color: INK.muted, width: 174 }))
      top += 16 + tiers.length * 26
    }
  }

  private list(x: number, y: number, lines: string[], empty: string, indent = 0): void {
    if (lines.length === 0) write(this, x, y, empty, { color: INK.muted })
    lines.forEach((line, index) => write(this, x + indent, y + index * 19, line))
  }
}

import { Scene } from 'phaser'
import { MANUAL_WAVES } from '../data/manuals'
import { VIEW } from '../sim/world'
import { createMenu, type ButtonSpec, type Menu } from '../view/menu'
import { applyDisplay } from '../view/display'
import { shopInfoView, type ShopInfoView } from '../view/shopInfoView'
import type { ActiveSet } from '../view/gearText'
import { drawIcon, INK, THEME, panel, write } from '../view/theme'
import type { Run } from '../sim/run'
import { closeOverlay } from './overlay'

type Page = 'stats' | 'build'

const PAGES: readonly { page: Page; label: string; x: number; w: number }[] = [
  { page: 'stats', label: 'Tổng quan', x: 20, w: 100 },
  { page: 'build', label: 'Bí kíp · Bảo vật', x: 128, w: 120 },
]
const MANUAL_ENTRY = { x: 20, top: 38, pitch: 55, width: 380 }
const RELIC_ENTRY = { x: 420, top: 38, pitch: 68, indent: 20, width: 190 }

export class ShopInfo extends Scene {
  private from!: string
  private run!: Run
  private menu!: Menu
  private page: Page = 'stats'

  constructor() {
    super('ShopInfo')
  }

  init({ from, run }: { from: string; run: Run }): void {
    this.from = from
    this.run = run
  }

  create(): void {
    applyDisplay(this)
    this.menu = createMenu(this, () => this.close())
    this.show('stats')
  }

  private close(): void {
    closeOverlay(this, this.from)
  }

  private show(page: Page): void {
    this.page = page
    for (const child of [...this.children.list]) child.destroy()
    this.add.rectangle(0, 0, VIEW.w, VIEW.h, THEME.night).setOrigin(0)
    panel(this, { x: 6, y: 6, w: 628, h: 348 }, THEME.gold)
    const view = shopInfoView(this.run)
    if (page === 'stats') this.drawStats(view)
    else this.drawBuild(view)
    this.menu.show([...this.pageButtons(), this.closeButton()])
  }

  private pageButtons(): ButtonSpec[] {
    return PAGES.map(({ page, label, x, w }) => ({
      id: `page-${page}`,
      box: { x, y: 322, w, h: 26 },
      label,
      selected: page === this.page,
      onPress: () => this.show(page),
    }))
  }

  private closeButton(): ButtonSpec {
    return { id: 'close', box: { x: 260, y: 322, w: 120, h: 26 }, label: 'Đóng (Esc)', onPress: () => this.close() }
  }

  private heading(x: number, y: number, text: string): void {
    write(this, x, y, text, { size: 13, color: INK.gold })
  }

  private drawStats({ stats, resonance, sets, counter }: ShopInfoView): void {
    this.heading(20, 16, 'Chỉ số')
    stats.forEach((line, index) => write(this, 20, 38 + index * 19, line))
    this.heading(210, 16, 'Cộng hưởng · 10/20/30: +10/25/50%')
    resonance.forEach((line, index) => write(this, 210, 38 + index * 19, line))
    this.drawSets(sets)
    this.heading(20, 246, 'Tương khắc')
    counter.forEach((line, index) => write(this, 20, 268 + index * 19, line))
  }

  private drawBuild({ manuals, relics }: ShopInfoView): void {
    this.drawManuals(manuals)
    this.drawRelics(relics)
  }

  private drawManuals(manuals: ShopInfoView['manuals']): void {
    const { x, top, pitch, width } = MANUAL_ENTRY
    this.heading(x, 16, `Bí kíp ${manuals.length}/${MANUAL_WAVES.length}`)
    if (manuals.length === 0) write(this, x, top, 'Chưa có bí kíp', { color: INK.muted })
    manuals.forEach(({ name, effect }, index) => {
      write(this, x, top + index * pitch, name)
      write(this, x, top + index * pitch + 15, effect, { color: INK.muted, width })
    })
  }

  private drawRelics(relics: ShopInfoView['relics']): void {
    const { x, top, pitch, indent, width } = RELIC_ENTRY
    this.heading(x, 16, 'Bảo vật')
    if (relics.length === 0) write(this, x, top, 'Chưa có bảo vật', { color: INK.muted })
    relics.forEach(({ id, name, description }, index) => {
      drawIcon(this, id, x + 8, top + index * pitch + 7, 16)
      write(this, x + indent, top + index * pitch, name)
      write(this, x + indent, top + index * pitch + 15, description, { color: INK.muted, width })
    })
  }

  private drawSets(sets: ActiveSet[]): void {
    this.heading(454, 16, 'Bộ đồ')
    let top = 36
    if (sets.length === 0) write(this, 454, top, 'Chưa mặc món bộ nào', { color: INK.muted })
    for (const { title, tiers } of sets) {
      write(this, 454, top, title)
      tiers.forEach((tier, index) => write(this, 454, top + 14 + index * 26, tier, { color: INK.muted, width: 174 }))
      top += 16 + tiers.length * 26
    }
  }
}

import { Scene } from 'phaser'
import { FORM_RANKS } from '../rules/form'
import { VIEW } from '../sim/world'
import { createMenu, type Menu } from '../view/menu'
import { shopInfoView, type ShopInfoView } from '../view/shopInfoView'
import { INK, THEME, panel, write } from '../view/theme'
import type { Run } from '../sim/run'
import { closeOverlay } from './overlay'

type Page = 'build' | 'levels'

const PAGES: { id: Page; label: string; x: number }[] = [
  { id: 'build', label: 'Chỉ số & trang bị', x: 120 },
  { id: 'levels', label: 'Cấp chiêu', x: 260 },
]
const COLUMNS = [140, 200, 370, 500]
const ITEMS_PER_COLUMN = 10

export class ShopInfo extends Scene {
  private from!: string
  private run!: Run
  private page!: Page
  private menu!: Menu

  constructor() {
    super('ShopInfo')
  }

  init({ from, run }: { from: string; run: Run }): void {
    this.from = from
    this.run = run
    this.page = 'build'
  }

  create(): void {
    this.menu = createMenu(this, () => this.close())
    this.render()
  }

  private close(): void {
    closeOverlay(this, this.from)
  }

  private show(page: Page): void {
    this.page = page
    this.render()
  }

  private render(): void {
    for (const child of [...this.children.list]) child.destroy()
    const view = shopInfoView(this.run)
    this.add.rectangle(0, 0, VIEW.w, VIEW.h, THEME.night).setOrigin(0)
    panel(this, { x: 6, y: 6, w: 628, h: 348 }, THEME.gold)
    if (this.page === 'build') this.drawBuild(view)
    else this.drawLevels(view)
    this.menu.show([
      ...PAGES.map(({ id, label, x }) => ({ id, box: { x, y: 322, w: 134, h: 26 }, label, onPress: () => this.show(id) })),
      { id: 'close', box: { x: 400, y: 322, w: 120, h: 26 }, label: 'Đóng (Esc)', onPress: () => this.close() },
    ])
  }

  private heading(x: number, y: number, text: string): void {
    write(this, x, y, text, { size: 13, color: INK.gold })
  }

  private drawBuild({ stats, items, counter }: ShopInfoView): void {
    this.heading(20, 16, 'Chỉ số')
    stats.forEach((line, index) => write(this, 20, 38 + index * 19, line))
    this.heading(210, 16, 'Trang bị đang có')
    if (items.length === 0) write(this, 210, 38, 'Chưa có trang bị', { color: INK.muted })
    items.forEach((line, index) => {
      const column = Math.floor(index / ITEMS_PER_COLUMN)
      write(this, 210 + column * 200, 38 + (index % ITEMS_PER_COLUMN) * 19, line)
    })
    this.heading(20, 246, 'Tương khắc')
    counter.forEach((line, index) => write(this, 20, 268 + index * 19, line))
  }

  private drawLevels({ skills, cooldownNote }: ShopInfoView): void {
    this.heading(20, 16, 'Chiêu')
    COLUMNS.forEach((x, index) => this.heading(x, 16, `Cấp ${FORM_RANKS[index]}`))
    skills.forEach(({ name, levels }, row) => {
      const y = 40 + row * 22
      write(this, 20, y, name)
      levels.forEach((text, index) => write(this, COLUMNS[index], y, text))
    })
    write(this, 20, 276, 'Số đầu là sát thương mỗi đòn (Linh Mộc: máu hồi).', { color: INK.muted })
    write(this, 20, 294, cooldownNote, { color: INK.muted })
  }
}

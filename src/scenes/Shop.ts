import { Scene } from 'phaser'
import { audio } from '../audio/engine'
import { STAGE } from '../data/stage'
import { buy, reroll, toggleLock, type Run } from '../sim/run'
import { createMenu, type ButtonSpec, type Menu } from '../view/menu'
import { shopView, type OfferView, type ShopView, type WornView } from '../view/shopView'
import { INK, THEME, panel, write } from '../view/theme'
import { openOverlay } from './overlay'
import { restFooter } from './restFooter'

const OFFER = { left: 10, top: 28, w: 152, h: 148, pitch: 156 }
const WORN = { left: 10, top: 210, w: 120, h: 80, pitch: 125 }

export class Shop extends Scene {
  private run!: Run
  private menu!: Menu

  constructor() {
    super('Shop')
  }

  init({ run }: { run: Run }): void {
    this.run = run
  }

  create(): void {
    audio.playTrack('menu')
    this.cameras.main.setBackgroundColor(THEME.night)
    this.menu = createMenu(this, () => openOverlay(this, 'RunMenu', { run: this.run }))
    this.render()
  }

  private apply(run: Run | null): void {
    if (!run) return
    this.run = run
    this.render()
  }

  private render(): void {
    for (const child of [...this.children.list]) child.destroy()
    const view = shopView(this.run)
    this.drawHeader(view)
    view.worn.forEach((worn, index) => this.drawWorn(worn, index))
    this.menu.show([
      ...view.offers.flatMap((offer, index) => this.drawOffer(offer, index)),
      this.rerollButton(view),
      ...restFooter(this, this.run),
    ])
  }

  private drawHeader({ wave, gold }: ShopView): void {
    write(this, 10, 6, `Cửa Hàng · sau màn ${wave}/${STAGE.lastWave}`, { size: 14, color: INK.gold })
    write(this, 630, 6, `Vàng: ${gold}`, { size: 14, color: INK.gold, originX: 1 })
  }

  private drawOffer(offer: OfferView, index: number): ButtonSpec[] {
    const x = OFFER.left + index * OFFER.pitch
    const width = OFFER.w - 12
    panel(this, { x, y: OFFER.top, w: OFFER.w, h: OFFER.h }, offer.locked ? THEME.gold : THEME.goldDim)
    write(this, x + 6, OFFER.top + 5, offer.name, { size: 12, color: INK.gold, width })
    write(this, x + 6, OFFER.top + 24, offer.kind, { size: 10, color: INK.muted, width })
    offer.comparison.forEach((line, row) => write(this, x + 6, OFFER.top + 44 + row * 16, line, { size: 10, width }))
    const refund = offer.refund > 0 ? ` · bán đồ cũ +${offer.refund}` : ''
    write(this, x + 6, OFFER.top + OFFER.h - 4, `Giá ${offer.price} vàng${refund}`, { size: 10, originY: 1, width })
    const y = OFFER.top + OFFER.h + 4
    return [
      {
        id: `buy-${index}`,
        box: { x, y, w: 90, h: 22 },
        label: offer.buyLabel,
        size: 11,
        enabled: offer.canBuy,
        onPress: () => this.apply(buy(this.run, index)),
      },
      {
        id: `lock-${index}`,
        box: { x: x + 94, y, w: 58, h: 22 },
        label: offer.locked ? 'Mở khóa' : 'Khóa',
        size: 11,
        enabled: offer.canLock,
        onPress: () => this.apply(toggleLock(this.run, index)),
      },
    ]
  }

  private drawWorn({ slot, name, description }: WornView, index: number): void {
    const x = WORN.left + index * WORN.pitch
    const width = WORN.w - 12
    panel(this, { x, y: WORN.top, w: WORN.w, h: WORN.h })
    write(this, x + 6, WORN.top + 4, slot, { size: 10, color: INK.muted })
    write(this, x + 6, WORN.top + 20, name ?? 'Chưa mặc', { size: 11, color: name ? INK.paper : INK.muted, width })
    write(this, x + 6, WORN.top + 50, description, { size: 10, width })
  }

  private rerollButton({ rerollPrice, canReroll }: ShopView): ButtonSpec {
    return {
      id: 'reroll',
      box: { x: 10, y: 297, w: 200, h: 24 },
      label: `Đổi hàng · ${rerollPrice} vàng`,
      size: 11,
      enabled: canReroll,
      onPress: () => this.apply(reroll(this.run)),
    }
  }
}

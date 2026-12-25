import { Scene } from 'phaser'
import { audio } from '../audio/engine'
import type { RunEvent } from '../rules/milestones'
import { buy, merge, nextWave, reroll, sell, toggleLock, FINAL_WAVE, type Run } from '../sim/run'
import { mergeEvents, purchaseEvents } from '../sim/runEvents'
import { createMenu, type ButtonSpec, type Menu } from '../view/menu'
import { shopView, type OfferView, type ShopView, type SlotView } from '../view/shopView'
import { INK, THEME, elementTextColor, panel, write } from '../view/theme'
import { openOverlay } from './overlay'
import { sessionOf } from './sessionOf'

const OFFER = { left: 10, top: 28, w: 152, h: 114, pitch: 156 }
const SLOT = { left: 10, top: 174, w: 100, h: 38, pitch: 104 }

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
    this.menu = createMenu(this, () => this.openMenu())
    this.render()
  }

  private openMenu(): void {
    openOverlay(this, 'RunMenu')
  }

  private apply(run: Run | null): void {
    if (!run) return
    this.run = run
    this.render()
  }

  private buyOffer(index: number): void {
    const bought = buy(this.run, index)
    if (bought) this.record(purchaseEvents(this.run, bought))
    this.apply(bought)
  }

  private mergeSlots(a: number, b: number): void {
    const merged = merge(this.run, a, b)
    if (merged) this.record(mergeEvents(merged, a, b))
    this.apply(merged)
  }

  private record(events: RunEvent[]): void {
    for (const event of events) sessionOf(this).record(event)
  }

  private render(): void {
    for (const child of [...this.children.list]) child.destroy()
    const view = shopView(this.run)
    this.drawHeader(view)
    this.drawBuild(view)
    this.menu.show([
      ...view.offers.flatMap((offer, index) => this.drawOffer(offer, index)),
      ...view.slots.flatMap((slot, index) => this.drawSlot(slot, index)),
      ...this.footerButtons(view),
    ])
  }

  private drawHeader({ wave, coins, itemCount }: ShopView): void {
    write(this, 10, 6, `Tiệm · sau màn ${wave}/${FINAL_WAVE}`, { size: 14, color: INK.gold })
    write(this, 320, 8, `Trang bị: ${itemCount}`, { originX: 0.5 })
    write(this, 630, 6, `Bạc: ${coins}`, { size: 14, color: INK.gold, originX: 1 })
  }

  private drawOffer(offer: OfferView, index: number): ButtonSpec[] {
    const x = OFFER.left + index * OFFER.pitch
    const width = OFFER.w - 12
    panel(this, { x, y: OFFER.top, w: OFFER.w, h: OFFER.h }, offer.locked ? THEME.gold : THEME.goldDim)
    write(this, x + 6, OFFER.top + 5, offer.name, { size: 13, color: INK.gold, width })
    write(this, x + 6, OFFER.top + 26, offer.kind, { size: 10, color: offer.sect ? elementTextColor(offer.sect) : INK.muted, width })
    write(this, x + 6, OFFER.top + 44, offer.description, { width })
    write(this, x + 6, OFFER.top + OFFER.h - 4, `Giá ${offer.price} bạc`, { originY: 1 })
    const y = OFFER.top + OFFER.h + 4
    return [
      {
        id: `buy-${index}`,
        box: { x, y, w: 90, h: 22 },
        label: offer.buyLabel,
        size: 11,
        enabled: offer.canBuy,
        onPress: () => this.buyOffer(index),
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

  private drawSlot(slot: SlotView | null, index: number): ButtonSpec[] {
    const x = SLOT.left + index * SLOT.pitch
    panel(this, { x, y: SLOT.top, w: SLOT.w, h: SLOT.h })
    const center = x + SLOT.w / 2
    if (!slot) {
      write(this, center, SLOT.top + SLOT.h / 2, 'Ô trống', { color: INK.muted, originX: 0.5, originY: 0.5 })
      return []
    }
    write(this, center, SLOT.top + 4, slot.name, { size: 12, originX: 0.5 })
    write(this, center, SLOT.top + 22, slot.kind, { size: 10, color: elementTextColor(slot.sect), originX: 0.5 })
    const y = SLOT.top + SLOT.h + 3
    return [
      {
        id: `merge-${index}`,
        box: { x, y, w: 42, h: 20 },
        label: 'Ghép',
        size: 10,
        enabled: slot.mergeWith !== null,
        onPress: () => slot.mergeWith !== null && this.mergeSlots(index, slot.mergeWith),
      },
      {
        id: `sell-${index}`,
        box: { x: x + 44, y, w: 56, h: 20 },
        label: slot.sellPrice === null ? 'Bán' : `Bán +${slot.sellPrice}`,
        size: 10,
        enabled: slot.sellPrice !== null,
        onPress: () => this.apply(sell(this.run, index)),
      },
    ]
  }

  private drawBuild({ resonance, generation }: ShopView): void {
    this.drawList(10, 'Cộng hưởng phái · cấp 10/20/30: +10/25/50%', resonance)
    this.drawList(322, 'Tương sinh · mỗi cặp +8% sát thương', generation)
  }

  private drawList(x: number, title: string, lines: string[]): void {
    const top = 240
    panel(this, { x, y: top, w: 308, h: 82 })
    write(this, x + 6, top + 4, title, { color: INK.gold })
    lines.forEach((line, index) => {
      write(this, x + 6 + Math.floor(index / 3) * 152, top + 23 + (index % 3) * 18, line, { size: 10 })
    })
  }

  private footerButtons({ wave, rerollPrice, canReroll }: ShopView): ButtonSpec[] {
    return [
      {
        id: 'reroll',
        box: { x: 10, y: 328, w: 200, h: 26 },
        label: `Đổi hàng · ${rerollPrice} bạc`,
        enabled: canReroll,
        onPress: () => this.apply(reroll(this.run)),
      },
      {
        id: 'info',
        box: { x: 218, y: 328, w: 98, h: 26 },
        label: 'Thông tin',
        size: 11,
        onPress: () => openOverlay(this, 'ShopInfo', { run: this.run }),
      },
      { id: 'menu', box: { x: 324, y: 328, w: 98, h: 26 }, label: 'Menu (Esc)', size: 11, onPress: () => this.openMenu() },
      {
        id: 'next',
        box: { x: 430, y: 328, w: 200, h: 26 },
        label: `Vào màn ${wave + 1}`,
        onPress: () => this.scene.start('Battle', { run: nextWave(this.run) }),
      },
    ]
  }
}

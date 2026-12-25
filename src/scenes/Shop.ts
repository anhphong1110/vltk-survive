import { Scene } from 'phaser'
import { audio } from '../audio/engine'
import { FINAL_WAVE } from '../data/waves'
import type { Rarity } from '../data/types'
import type { SlotId } from '../data/trees/types'
import { buy, reroll, toggleLock, type Run } from '../sim/run'
import { gearEvents } from '../sim/runEvents'
import { createMenu, type ButtonSpec, type Menu } from '../view/menu'
import { applyDisplay } from '../view/display'
import { shopView, type OfferView, type ShopView, type WornView } from '../view/shopView'
import { drawIcon, INK, TEXT, THEME, panel, write } from '../view/theme'
import { openOverlay } from './overlay'
import { restFooter } from './restFooter'
import { sessionOf } from './sessionOf'

const OFFER = { left: 10, top: 25, w: 152, h: 162, pitch: 156 }
const WORN = { left: 10, top: 211, w: 124, h: 90, pitch: 124 }
const RARITY_INKS: Record<Rarity, string> = { thuong: INK.paper, quy: '#8fc8ff', hiem: '#ffb347' }
const RARITY_BORDERS: Record<Rarity, number> = { thuong: THEME.goldDim, quy: 0x8fc8ff, hiem: 0xffb347 }

export class Shop extends Scene {
  private run!: Run
  private menu!: Menu
  private slot?: SlotId
  private focusId?: string

  constructor() {
    super('Shop')
  }

  init({ run, slot, focusId }: { run: Run; slot?: SlotId; focusId?: string }): void {
    this.run = run
    this.slot = slot
    this.focusId = focusId
  }

  create(): void {
    applyDisplay(this)
    audio.playTrack('menu')
    this.cameras.main.setBackgroundColor(THEME.night)
    this.menu = createMenu(this, () => openOverlay(this, 'RunMenu', { run: this.run }))
    this.render(this.focusId)
  }

  private apply(run: Run | null): void {
    if (!run) return
    this.run = run
    this.render()
  }

  private purchase(index: number): void {
    const bought = buy(this.run, index)
    for (const event of gearEvents(this.run, bought)) sessionOf(this).record(event)
    this.apply(bought)
  }

  private render(focusId?: string): void {
    for (const child of [...this.children.list]) child.destroy()
    const view = shopView(this.run)
    this.drawHeader(view)
    view.worn.forEach((worn, index) => this.drawWorn(worn, index))
    this.menu.show(
      [
        ...view.offers.flatMap((offer, index) => this.drawOffer(offer, index)),
        this.rerollButton(view),
        ...restFooter(this, this.run, this.slot),
      ],
      focusId,
    )
  }

  private drawHeader({ wave, gold, sets }: ShopView): void {
    write(this, 10, 6, `Cửa Hàng · sau màn ${wave}/${FINAL_WAVE}`, { size: 14, color: INK.gold })
    write(this, 630, 6, `Vàng: ${gold}`, { size: 14, color: INK.gold, originX: 1 })
    write(this, 320, 10, sets, { color: INK.muted, originX: 0.5 })
  }

  private drawOffer(offer: OfferView, index: number): ButtonSpec[] {
    const x = OFFER.left + index * OFFER.pitch
    const card = panel(this, { x, y: OFFER.top, w: OFFER.w, h: OFFER.h }, RARITY_BORDERS[offer.rarity])
    if (offer.locked) card.setStrokeStyle(3, RARITY_BORDERS[offer.rarity])
    drawIcon(this, offer.gearId, x + 21, OFFER.top + 20, 30)
    write(this, x + 40, OFFER.top + 4, offer.name, { size: 12, color: RARITY_INKS[offer.rarity], width: OFFER.w - 46 })
    const kind = offer.locked ? `${offer.kind} · đã khóa` : offer.kind
    const width = OFFER.w - 12
    write(this, x + 6, OFFER.top + 38, kind, { color: INK.muted, width })
    write(this, x + 6, OFFER.top + 51, offer.setLine, { color: INK.gold, width })
    write(this, x + 6, OFFER.top + 64, offer.comparison.join('\n'), { width })
    write(this, x + 6, OFFER.top + 116, offer.shift, { color: INK.muted, width })
    const refund = offer.refund > 0 ? `\nBán đồ cũ +${offer.refund}` : ''
    write(this, x + 6, OFFER.top + OFFER.h - 3, `Giá ${offer.price} vàng${refund}`, { originY: 1, width, color: INK.gold })
    return this.offerButtons(offer, index, x)
  }

  private offerButtons(offer: OfferView, index: number, x: number): ButtonSpec[] {
    const y = OFFER.top + OFFER.h + 2
    return [
      {
        id: `buy-${index}`,
        box: { x, y, w: 66, h: 20 },
        label: offer.buyLabel,
        size: 10,
        enabled: offer.canBuy,
        onPress: () => this.purchase(index),
      },
      {
        id: `lock-${index}`,
        box: { x: x + 70, y, w: 50, h: 20 },
        label: offer.locked ? 'Mở khóa' : 'Khóa',
        size: 10,
        enabled: offer.canLock,
        onPress: () => this.apply(toggleLock(this.run, index)),
      },
      {
        id: `view-${index}`,
        box: { x: x + 124, y, w: 28, h: 20 },
        label: 'Xem',
        size: 10,
        onPress: () => openOverlay(this, 'GearPreview', { run: this.run, index }),
      },
    ]
  }

  private drawWorn({ slot, gearId, name, description, element, hidden, linked }: WornView, index: number): void {
    const x = WORN.left + index * WORN.pitch
    const width = WORN.w - 12
    panel(this, { x, y: WORN.top, w: WORN.w, h: WORN.h })
    write(this, x + 6, WORN.top + 4, element ? `${slot} · ${element}` : slot, { color: linked ? INK.gold : INK.muted })
    if (gearId) drawIcon(this, gearId, x + WORN.w - 16, WORN.top + 15, 24)
    write(this, x + 6, WORN.top + 27, name ?? 'Chưa mặc', { color: name ? INK.paper : INK.muted, width })
    write(this, x + 6, WORN.top + 40, description, { width })
    write(this, x + 6, WORN.top + 65, hidden, { color: linked ? INK.gold : INK.muted, width })
  }

  private rerollButton({ rerollPrice, canReroll, gold }: ShopView): ButtonSpec {
    const short = gold < rerollPrice ? ' · thiếu vàng' : ''
    return {
      id: 'reroll',
      box: { x: 10, y: 304, w: 200, h: 21 },
      label: `Đổi hàng · ${rerollPrice} vàng${short}`,
      size: short ? TEXT.body : 12,
      enabled: canReroll,
      onPress: () => this.apply(reroll(this.run)),
    }
  }
}

import { Scene } from 'phaser'
import { audio } from '../audio/engine'
import { STAGE } from '../data/stage'
import type { Rarity } from '../data/types'
import type { SlotId } from '../data/trees/types'
import { buy, reroll, toggleLock, type Run } from '../sim/run'
import { createMenu, type ButtonSpec, type Menu } from '../view/menu'
import { applyDisplay } from '../view/display'
import { shopView, type OfferView, type ShopView, type WornView } from '../view/shopView'
import { drawIcon, INK, TEXT, THEME, panel, write } from '../view/theme'
import { openOverlay } from './overlay'
import { restFooter } from './restFooter'

const OFFER = { left: 10, top: 28, w: 152, h: 152, pitch: 156 }
const WORN = { left: 10, top: 212, w: 120, h: 82, pitch: 125 }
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

  private drawHeader({ wave, gold }: ShopView): void {
    write(this, 10, 6, `Cửa Hàng · sau màn ${wave}/${STAGE.lastWave}`, { size: 14, color: INK.gold })
    write(this, 630, 6, `Vàng: ${gold}`, { size: 14, color: INK.gold, originX: 1 })
  }

  private drawOffer(offer: OfferView, index: number): ButtonSpec[] {
    const x = OFFER.left + index * OFFER.pitch
    const card = panel(this, { x, y: OFFER.top, w: OFFER.w, h: OFFER.h }, RARITY_BORDERS[offer.rarity])
    if (offer.locked) card.setStrokeStyle(3, RARITY_BORDERS[offer.rarity])
    drawIcon(this, offer.gearId, x + 21, OFFER.top + 20, 30)
    write(this, x + 40, OFFER.top + 5, offer.name, { size: 12, color: RARITY_INKS[offer.rarity], width: OFFER.w - 46 })
    const kind = offer.locked ? `${offer.kind} · đã khóa` : offer.kind
    const width = OFFER.w - 12
    write(this, x + 6, OFFER.top + 40, kind, { color: INK.muted, width })
    write(this, x + 6, OFFER.top + 55, offer.comparison.join('\n'), { width })
    const refund = offer.refund > 0 ? `\nBán đồ cũ +${offer.refund}` : ''
    write(this, x + 6, OFFER.top + OFFER.h - 4, `Giá ${offer.price} vàng${refund}`, { originY: 1, width, color: INK.gold })
    const y = OFFER.top + OFFER.h + 4
    return [
      {
        id: `buy-${index}`,
        box: { x, y, w: 90, h: 22 },
        label: offer.buyLabel,
        enabled: offer.canBuy,
        onPress: () => this.apply(buy(this.run, index)),
      },
      {
        id: `lock-${index}`,
        box: { x: x + 94, y, w: 58, h: 22 },
        label: offer.locked ? 'Mở khóa' : 'Khóa',
        enabled: offer.canLock,
        onPress: () => this.apply(toggleLock(this.run, index)),
      },
    ]
  }

  private drawWorn({ slot, gearId, name, description }: WornView, index: number): void {
    const x = WORN.left + index * WORN.pitch
    const width = WORN.w - 12
    panel(this, { x, y: WORN.top, w: WORN.w, h: WORN.h })
    write(this, x + 6, WORN.top + 6, slot, { color: INK.muted })
    if (gearId) drawIcon(this, gearId, x + WORN.w - 16, WORN.top + 15, 24)
    write(this, x + 6, WORN.top + 28, name ?? 'Chưa mặc', { color: name ? INK.paper : INK.muted, width })
    write(this, x + 6, WORN.top + 43, description, { width })
  }

  private rerollButton({ rerollPrice, canReroll, gold }: ShopView): ButtonSpec {
    const short = gold < rerollPrice ? ' · thiếu vàng' : ''
    return {
      id: 'reroll',
      box: { x: 10, y: 297, w: 200, h: 24 },
      label: `Đổi hàng · ${rerollPrice} vàng${short}`,
      size: short ? TEXT.body : 12,
      enabled: canReroll,
      onPress: () => this.apply(reroll(this.run)),
    }
  }
}

import { Scene } from 'phaser'
import { audio } from '../audio/engine'
import type { SlotId } from '../data/trees/types'
import type { Side } from '../rules/buffs'
import { bindBuff, learn, undoLearn } from '../sim/arts'
import { STAGE } from '../data/stage'
import type { Run } from '../sim/run'
import { artsView, type ArtsSlotView, type ArtsView } from '../view/artsView'
import { createMenu, type ButtonSpec, type Menu } from '../view/menu'
import { INK, THEME, panel, write } from '../view/theme'
import type { BuffId } from '../data/buffs'
import { loadoutOf } from '../sim/loadout'
import { closeOverlay, openOverlay } from './overlay'
import { restFooter } from './restFooter'

const CARD = { left: 10, top: 28, w: 130, h: 92, pitchX: 134, pitchY: 98 }
const DETAIL = { x: 416, y: 28, w: 214, h: 294 }
const SIDE_NAMES = ['chuột trái', 'chuột phải'] as const

export class Arts extends Scene {
  private run!: Run
  private menu!: Menu
  private selected!: SlotId
  private battle?: string

  constructor() {
    super('Arts')
  }

  init({ run, from }: { run: Run; from?: string }): void {
    this.run = run
    this.battle = from
    this.selected = 'root'
  }

  create(): void {
    if (!this.battle) audio.playTrack('menu')
    this.cameras.main.setBackgroundColor(THEME.night)
    this.menu = createMenu(this, () => this.back())
    this.render()
  }

  private back(): void {
    if (this.battle) closeOverlay(this, this.battle, { run: this.run })
    else openOverlay(this, 'RunMenu', { run: this.run })
  }

  private apply(run: Run | null): void {
    if (!run) return
    this.run = run
    this.render()
  }

  private select(slot: SlotId): void {
    this.selected = slot
    this.render()
  }

  private bind(side: Side): void {
    this.apply(bindBuff(this.run, side, loadoutOf(this.run).tree.nodes[this.selected] as BuffId))
  }

  private render(): void {
    for (const child of [...this.children.list]) child.destroy()
    const view = artsView(this.run)
    this.drawHeader(view)
    const selected = view.slots.find((slot) => slot.slot === this.selected)!
    this.drawDetail(selected)
    this.menu.show([
      ...view.slots.map((slot, index) => this.card(slot, index)),
      ...this.actions(view, selected),
      ...(this.battle ? [this.closeButton()] : restFooter(this, this.run)),
    ])
  }

  private closeButton(): ButtonSpec {
    return { id: 'close', box: { x: 422, y: 328, w: 208, h: 26 }, label: 'Đóng', onPress: () => this.back() }
  }

  private drawHeader({ wave, exp, gold }: ArtsView): void {
    const place = this.battle ? 'sân tập' : `sau màn ${wave}/${STAGE.lastWave}`
    const purse = this.battle ? `Kinh nghiệm: ${exp}` : `Kinh nghiệm: ${exp} · Vàng: ${gold}`
    write(this, 10, 6, `Võ Công · ${place}`, { size: 14, color: INK.gold })
    write(this, 630, 6, purse, { size: 14, color: INK.gold, originX: 1 })
  }

  private card(slot: ArtsSlotView, index: number): ButtonSpec {
    const marker = slot.bound === null ? '' : ` · ${SIDE_NAMES[slot.bound]}`
    const price = slot.cost === null ? 'tối đa' : `giá ${slot.cost}`
    return {
      id: slot.slot,
      box: {
        x: CARD.left + (index % 3) * CARD.pitchX,
        y: CARD.top + Math.floor(index / 3) * CARD.pitchY,
        w: CARD.w,
        h: CARD.h,
      },
      label: slot.name,
      detail: `${slot.kind} · ${slot.rank}\n${price}${marker}`,
      size: 12,
      onPress: () => this.select(slot.slot),
    }
  }

  private drawDetail(slot: ArtsSlotView): void {
    panel(this, DETAIL, THEME.gold)
    const x = DETAIL.x + 8
    const width = DETAIL.w - 16
    write(this, x, 34, slot.name, { size: 14, color: INK.gold })
    write(this, x, 54, `${slot.kind} · cấp ${slot.rank}`, { size: 10, color: INK.muted })
    write(this, x, 70, slot.description, { size: 10, width })
    write(this, x, 90, 'Hiện tại', { size: 10, color: INK.gold })
    write(this, x, 104, slot.current ?? 'Chưa học', { size: 10, width })
    write(this, x, 146, 'Cấp sau', { size: 10, color: INK.gold })
    write(this, x, 160, slot.next ?? 'Đã tối đa', { size: 10, width })
    write(this, x, 204, slot.cost === null ? '' : `Giá: ${slot.cost} kinh nghiệm`, { size: 10 })
    write(this, x, 220, slot.missing ?? '', { size: 10, color: INK.muted, width })
  }

  private actions(view: ArtsView, slot: ArtsSlotView): ButtonSpec[] {
    const binds = slot.kind === 'Buff' ? ([0, 1] as const) : []
    return [
      {
        id: 'learn',
        box: { x: 424, y: 240, w: 198, h: 24 },
        label: 'Nâng cấp',
        size: 11,
        enabled: slot.canLearn,
        onPress: () => this.apply(learn(this.run, slot.slot)),
      },
      ...binds.map((side) => ({
        id: `bind-${side}`,
        box: { x: 424 + side * 101, y: 268, w: 97, h: 22 },
        label: `Gắn ${SIDE_NAMES[side]}`,
        size: 10,
        enabled: slot.canBind[side],
        onPress: () => this.bind(side),
      })),
      {
        id: 'undo',
        box: { x: 424, y: 294, w: 198, h: 24 },
        label: 'Hoàn lại',
        size: 11,
        enabled: view.canUndo,
        onPress: () => this.apply(undoLearn(this.run)),
      },
    ]
  }
}

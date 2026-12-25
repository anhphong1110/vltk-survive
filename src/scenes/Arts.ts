import { Scene } from 'phaser'
import { audio } from '../audio/engine'
import type { SlotId } from '../data/trees/types'
import type { Side } from '../rules/buffs'
import { bindBuff, learn, switchVariant, undoLearn } from '../sim/arts'
import { FINAL_WAVE } from '../data/waves'
import type { VariantId } from '../data/variants'
import type { Run } from '../sim/run'
import { artsView, type ArtsSlotView, type ArtsView } from '../view/artsView'
import { applyDisplay } from '../view/display'
import { createMenu, type ButtonSpec, type Menu } from '../view/menu'
import { drawIcon, INK, TEXT, THEME, panel, write } from '../view/theme'
import { drawTree, SIDE_NAMES, treeNode } from '../view/treeView'
import type { BuffId } from '../data/buffs'
import { loadoutOf } from '../sim/loadout'
import { closeOverlay, openOverlay } from './overlay'
import { restFooter } from './restFooter'
import { variantPicker } from './variantPicker'

const DETAIL = { x: 420, y: 28, w: 212, h: 294 }

export class Arts extends Scene {
  private run!: Run
  private menu!: Menu
  private selected!: SlotId
  private picking = false
  private focusId?: string
  private battle?: string
  private fromBattle = false

  constructor() {
    super('Arts')
  }

  init({ run, from, slot = 'root', focusId, fromBattle = false }: { run: Run; from?: string; slot?: SlotId; focusId?: string; fromBattle?: boolean }): void {
    this.run = run
    this.fromBattle = fromBattle
    this.battle = from
    this.selected = slot
    this.focusId = focusId
    this.picking = false
  }

  create(): void {
    applyDisplay(this)
    if (!this.battle) audio.playTrack('menu')
    this.cameras.main.setBackgroundColor(THEME.night)
    this.menu = createMenu(this, () => this.back(), this.fromBattle)
    this.render(this.focusId)
  }

  private back(): void {
    if (this.picking) this.closePicker()
    else if (this.battle) closeOverlay(this, this.battle, { run: this.run })
    else openOverlay(this, 'RunMenu', { run: this.run })
  }

  private apply(run: Run | null, focusId?: string): void {
    if (!run) return
    this.run = run
    this.render(focusId)
  }

  private openPicker(): void {
    this.picking = true
    this.render('variant-0')
  }

  private closePicker(): void {
    this.picking = false
    this.render('learn')
  }

  private pick(slot: ArtsSlotView, variant: VariantId): void {
    const choose = slot.pick === 'learn' ? learn : switchVariant
    this.picking = false
    this.apply(choose(this.run, slot.slot, variant), 'learn')
  }

  private select(slot: SlotId): void {
    this.selected = slot
    this.render()
  }

  private bind(side: Side): void {
    this.apply(bindBuff(this.run, side, loadoutOf(this.run).tree.nodes[this.selected] as BuffId))
  }

  private undo(slot: SlotId): void {
    this.selected = slot
    this.apply(undoLearn(this.run))
  }

  private render(focusId?: string): void {
    for (const child of [...this.children.list]) child.destroy()
    const view = artsView(this.run)
    this.drawHeader(view)
    const selected = view.slots.find((slot) => slot.slot === this.selected)!
    if (this.picking) return this.showPicker(selected, focusId)
    drawTree(this, view)
    this.drawDetail(selected)
    this.menu.show(
      [
        ...view.slots.map((slot) => treeNode(slot, slot.slot === this.selected, () => this.select(slot.slot))),
        ...this.actions(view, selected),
        ...(this.battle ? [this.closeButton()] : restFooter(this, this.run, this.selected)),
      ],
      focusId,
    )
  }

  private showPicker(slot: ArtsSlotView, focusId?: string): void {
    const buttons = variantPicker(this, {
      slot,
      training: this.run.training,
      onPick: (variant) => this.pick(slot, variant),
      onCancel: () => this.closePicker(),
    })
    this.menu.show(buttons, focusId)
  }

  private closeButton(): ButtonSpec {
    return { id: 'close', box: { x: 422, y: 328, w: 208, h: 26 }, label: 'Đóng', onPress: () => this.back() }
  }

  private drawHeader({ wave, exp, gold }: ArtsView): void {
    const place = this.battle ? 'sân tập' : `sau màn ${wave}/${FINAL_WAVE}`
    const purse = this.battle ? `Kinh nghiệm: ${exp}` : `Kinh nghiệm: ${exp} · Vàng: ${gold}`
    write(this, 10, 6, `Võ Công · ${place}`, { size: 14, color: INK.gold })
    write(this, 630, 6, purse, { size: 14, color: INK.gold, originX: 1 })
  }

  private drawDetail(slot: ArtsSlotView): void {
    panel(this, DETAIL, THEME.gold)
    const x = DETAIL.x + 8
    const width = DETAIL.w - 16
    drawIcon(this, slot.id, DETAIL.x + DETAIL.w - 24, 48, 32)
    write(this, x, 34, slot.name, { size: 14, color: INK.gold })
    write(this, x, 54, `${slot.kind} · cấp ${slot.rank}`, { color: INK.muted })
    const description = slot.variant ? `${slot.description} · Hướng: ${slot.variant.name}` : slot.description
    write(this, x, 70, description, { width, color: slot.variant ? INK.gold : INK.paper })
    write(this, x, 90, 'Hiện tại', { color: INK.gold })
    write(this, x, 104, slot.current ?? 'Chưa học', { width })
    write(this, x, 146, 'Cấp sau', { color: INK.gold })
    write(this, x, 160, slot.next ?? 'Đã tối đa', { width })
    write(this, x, 200, slot.cost === null ? '' : `Giá: ${slot.cost} kinh nghiệm`)
    write(this, x, 214, slot.missing ?? '', { color: INK.muted, width })
  }

  private actions(view: ArtsView, slot: ArtsSlotView): ButtonSpec[] {
    const binds = slot.kind === 'Buff' ? ([0, 1] as const) : []
    return [
      {
        id: 'learn',
        box: { x: 428, y: 240, w: 196, h: 24 },
        label: learnLabel(slot),
        enabled: slot.canLearn,
        onPress: () => (slot.pick === 'learn' ? this.openPicker() : this.apply(learn(this.run, slot.slot))),
      },
      ...variantLabels(slot).map((label) => ({
        id: 'variant',
        box: { x: 428, y: 268, w: 196, h: 22 },
        label,
        size: TEXT.body,
        onPress: () => this.openPicker(),
      })),
      ...binds.map((side) => ({
        id: `bind-${side}`,
        box: { x: 428 + side * 100, y: 268, w: 96, h: 22 },
        label: `${slot.bound === side ? 'Đang gắn' : 'Gắn'} ${SIDE_NAMES[side]}`,
        size: TEXT.body,
        selected: slot.bound === side,
        enabled: slot.canBind[side],
        onPress: () => this.bind(side),
      })),
      {
        id: 'undo',
        box: { x: 428, y: 294, w: 196, h: 22 },
        label: view.undo?.label ?? 'Chưa có gì để hoàn lại',
        size: TEXT.body,
        enabled: view.undo !== null,
        onPress: () => view.undo && this.undo(view.undo.slot),
      },
    ]
  }
}

function learnLabel({ canLearn, state, missing, pick }: ArtsSlotView): string {
  if (canLearn) return pick === 'learn' ? 'Chọn hướng' : 'Nâng cấp'
  if (state === 'maxed') return 'Đã tối đa'
  return missing ? 'Còn khóa' : 'Thiếu kinh nghiệm'
}

function variantLabels({ pick, variant }: ArtsSlotView): string[] {
  if (pick === 'switch') return ['Đổi hướng']
  if (pick === 'view') return [variant ? `Hướng: ${variant.name}` : 'Xem 3 hướng']
  return []
}

import { Scene } from 'phaser'
import { VIEW } from '../sim/world'
import type { Run } from '../sim/run'
import { clearTrainingGear, equipTraining, equipTrainingSet } from '../sim/trainingGear'
import { applyDisplay } from '../view/display'
import type { ActiveSet } from '../view/gearText'
import { createMenu, type ButtonSpec, type Menu } from '../view/menu'
import { INK, TEXT, THEME, write } from '../view/theme'
import { trainingGearView, type TrainingGearRow, type TrainingGearView } from '../view/trainingGearView'
import { closeOverlay } from './overlay'

const ROWS = { top: 30, pitch: 36, h: 32 }
const CHOICE_BOXES = [
  { x: 70, w: 126 },
  { x: 200, w: 126 },
  { x: 330, w: 44 },
]
const HIDDEN = { top: 214, pitch: 14 }
const SIDE = { x: 392, width: 240, top: 30, tierPitch: 26, statsTop: 214 }
const FOOTER = { y: 330, h: 24 }

export class TrainingGear extends Scene {
  private from!: string
  private run!: Run
  private menu!: Menu

  constructor() {
    super('TrainingGear')
  }

  init({ from, run }: { from: string; run: Run }): void {
    this.from = from
    this.run = run
  }

  create(): void {
    applyDisplay(this)
    this.menu = createMenu(this, () => this.back())
    this.render()
  }

  private back(): void {
    closeOverlay(this, this.from, { run: this.run })
  }

  private apply(run: Run | null): void {
    if (!run) return
    this.run = run
    this.render()
  }

  private render(): void {
    for (const child of [...this.children.list]) child.destroy()
    this.add.rectangle(0, 0, VIEW.w, VIEW.h, THEME.night).setOrigin(0)
    const view = trainingGearView(this.run)
    this.draw(view)
    this.menu.show([...view.rows.flatMap((row, index) => this.choiceButtons(row, index)), ...this.footer()])
  }

  private draw({ rows, sets, stats }: TrainingGearView): void {
    write(this, 10, 8, 'Sân tập · Trang Bị', { size: 14, color: INK.gold })
    rows.forEach(({ name, hidden }, index) => {
      write(this, 10, ROWS.top + index * ROWS.pitch + ROWS.h / 2, name, { color: INK.muted, originY: 0.5 })
      write(this, 10, HIDDEN.top + index * HIDDEN.pitch, hidden)
    })
    this.drawSets(sets)
    stats.forEach((line, index) => write(this, SIDE.x, SIDE.statsTop + index * HIDDEN.pitch, line))
  }

  private drawSets(sets: ActiveSet[]): void {
    let top: number = SIDE.top
    if (sets.length === 0) write(this, SIDE.x, top, 'Chưa mặc món bộ nào', { color: INK.muted })
    for (const { title, tiers } of sets) {
      write(this, SIDE.x, top, title, { size: 11, color: INK.gold })
      tiers.forEach((tier, index) => write(this, SIDE.x, top + 16 + index * SIDE.tierPitch, tier, { width: SIDE.width }))
      top += 20 + tiers.length * SIDE.tierPitch
    }
  }

  private choiceButtons({ slot, choices }: TrainingGearRow, index: number): ButtonSpec[] {
    return choices.map(({ gearId, label, detail, selected }, column) => ({
      id: `${slot}-${gearId ?? 'none'}`,
      box: { ...CHOICE_BOXES[column], y: ROWS.top + index * ROWS.pitch, h: ROWS.h },
      label,
      detail: detail || undefined,
      size: 10,
      selected,
      onPress: () => this.apply(equipTraining(this.run, slot, gearId)),
    }))
  }

  private footer(): ButtonSpec[] {
    const button = (id: string, x: number, w: number, label: string, onPress: () => void) => ({
      id,
      box: { x, y: FOOTER.y, w, h: FOOTER.h },
      label,
      size: TEXT.body + 1,
      onPress,
    })
    return [
      button('set-thienLoi', 10, 110, 'Mặc Thiên Lôi', () => this.apply(equipTrainingSet(this.run, 'thienLoi'))),
      button('set-huyenVu', 124, 110, 'Mặc Huyền Vũ', () => this.apply(equipTrainingSet(this.run, 'huyenVu'))),
      button('clear', 238, 80, 'Tháo hết', () => this.apply(clearTrainingGear(this.run))),
      button('close', 520, 110, 'Quay lại (Esc)', () => this.back()),
    ]
  }
}

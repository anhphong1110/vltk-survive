import { Scene, type Input } from 'phaser'
import type { Run } from '../sim/run'
import { VIEW } from '../sim/world'
import { applyDisplay } from '../view/display'
import type { Box } from '../view/focus'
import { createMenu, type ButtonSpec, type Menu } from '../view/menu'
import {
  runMenuBack,
  runMenuClick,
  runMenuPage,
  type RunContext,
  type RunMenuAction,
  type RunMenuScreen,
} from '../view/runMenuView'
import { INK, THEME, panel, write } from '../view/theme'
import { closeOverlay } from './overlay'
import { recordRest } from './restFooter'
import { settingButtons } from './settingButtons'

const PANEL: Box = { x: 100, y: 18, w: 440, h: 320 }
const STACK = { x: 220, top: 156, w: 200, h: 30, pitch: 36 }
const SETTINGS_BACK: Box = { x: 220, y: 290, w: 200, h: 30 }

export class RunMenu extends Scene {
  private from!: string
  private run?: Run
  private training?: Run
  private shown!: RunMenuScreen
  private menu!: Menu

  constructor() {
    super('RunMenu')
  }

  init({ from, run, training }: { from: string; run?: Run; training?: Run }): void {
    this.from = from
    this.run = run
    this.training = training
    this.shown = 'root'
  }

  create(): void {
    this.menu = createMenu(this, () => this.perform(runMenuBack(this.shown)))
    applyDisplay(this)
    this.input.on('pointerdown', (pointer: Input.Pointer) => {
      if (pointer.button !== 0) return
      const { x, y } = this.cameras.main.getWorldPoint(pointer.x, pointer.y)
      const inside = x >= PANEL.x && x <= PANEL.x + PANEL.w && y >= PANEL.y && y <= PANEL.y + PANEL.h
      this.perform(runMenuClick(this.shown, this.context, inside))
    })
    this.render()
  }

  private get context(): RunContext {
    if (this.training) return 'training'
    return this.from === 'Battle' ? 'battle' : 'shop'
  }

  private perform(action: RunMenuAction | null): void {
    if (!action) return
    if (action.type === 'resume') closeOverlay(this, this.from)
    else if (action.type === 'leave') this.leave()
    else if (action.type === 'arts') this.openPage('Arts')
    else if (action.type === 'gear') this.openPage('TrainingGear')
    else {
      this.shown = action.screen
      this.render(action.focus ?? runMenuPage(action.screen, this.context).focus)
    }
  }

  private openPage(page: 'Arts' | 'TrainingGear'): void {
    this.scene.stop()
    this.scene.launch(page, { from: this.from, run: this.training })
  }

  private leave(): void {
    if (this.run) recordRest(this, this.run)
    this.scene.stop(this.from)
    this.scene.start('Menu')
  }

  private render(focus?: string): void {
    for (const child of [...this.children.list]) child.destroy()
    const page = runMenuPage(this.shown, this.context)
    this.add.rectangle(0, 0, VIEW.w, VIEW.h, THEME.night, 0.8).setOrigin(0)
    panel(this, PANEL, THEME.gold)
    write(this, VIEW.w / 2, 40, page.title, { size: 22, color: INK.gold, originX: 0.5, originY: 0.5 })
    page.lines.forEach((line, index) => write(this, VIEW.w / 2, 80 + index * 22, line, { originX: 0.5 }))
    const settings = this.shown === 'settings' ? settingButtons(this, () => this.render()) : []
    const buttons: ButtonSpec[] = page.buttons.map((button, index) => ({
      id: button.id,
      box: this.shown === 'settings' ? SETTINGS_BACK : { x: STACK.x, y: STACK.top + index * STACK.pitch, w: STACK.w, h: STACK.h },
      label: button.label,
      onPress: () => this.perform(button.action),
    }))
    this.menu.show([...settings, ...buttons], focus)
  }
}

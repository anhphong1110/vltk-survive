import { Scene, type GameObjects } from 'phaser'
import { VIEW } from '../sim/world'
import { noticeText } from '../view/noticeText'
import { INK, THEME, panel, write } from '../view/theme'
import { sessionOf } from './sessionOf'
import { applyDisplay } from '../view/display'

const DURATION = 5000
const TOP = 34
const LINE_HEIGHT = 18
const WIDTH = 420

export class Notices extends Scene {
  private shown: GameObjects.GameObject[] = []
  private remaining = 0

  constructor() {
    super('Notices')
  }

  create(): void {
    applyDisplay(this)
  }

  update(_time: number, delta: number): void {
    this.remaining -= delta
    if (this.remaining > 0) return
    for (const object of this.shown) object.destroy()
    this.shown = []
    const lines = sessionOf(this).takeNotices().map(noticeText)
    if (lines.length > 0) this.showLines(lines)
  }

  private showLines(lines: string[]): void {
    this.remaining = DURATION
    const box = { x: (VIEW.w - WIDTH) / 2, y: TOP, w: WIDTH, h: lines.length * LINE_HEIGHT + 8 }
    this.shown = [
      panel(this, box, THEME.gold),
      ...lines.map((line, index) =>
        write(this, VIEW.w / 2, TOP + 6 + index * LINE_HEIGHT, line, { size: 12, color: INK.gold, originX: 0.5 }),
      ),
    ]
  }
}

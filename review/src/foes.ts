import { sceneOfWave } from '../../src/art/artGroups.ts'
import { FOE_FPS, foeFrame, hasTwoWindups, paintFoe } from '../../src/art/figures/foes.ts'
import type { FoeFrame } from '../../src/art/figures/sheetFrames.ts'
import { SCARF_COLORS, tintOf } from '../../src/art/palette.ts'
import { createPhaserHost } from '../../src/battle/phaser/host.ts'
import { ELEMENTS, type ElementId } from '../../src/contracts/elements.ts'
import { ELEMENT_NAMES } from '../../src/view-models/shared/gearLabels.ts'
import { FOE_ITEMS, ZONE_ITEMS, type FoeItem } from './catalog.ts'
import { choices, el } from './dom.ts'
import type { Feedback } from './feedback.ts'
import { figuresOf, foeOwners, lostNotice } from './lostArt.ts'
import { markControl } from './marks.ts'
import { arrived, drawWhileSeen, framedCamera, NO_SHAKE, settled, type Tick } from './stage.ts'

const WIDTH = 600
const HEIGHT = 420
const COLUMN = 200
const ONE_ROW_FEET = [90]
const TWO_ROW_FEET = [-15, 185]
const FLOOR_COLOR = 0x4a5246
const WINDUP_FPS = 3

interface Column {
  readonly title: string
  readonly pose: (figure: Parameters<typeof foeFrame>[0], seconds: number) => FoeFrame | null
}

const windup = (first: number, seconds: number) => first + (Math.floor(seconds * WINDUP_FPS) % 2)

const COLUMNS: readonly Column[] = [
  { title: 'Chạy', pose: (figure, seconds) => foeFrame(figure, 'run', Math.floor(seconds * FOE_FPS), 0) },
  { title: 'Lấy đà A', pose: (figure, seconds) => foeFrame(figure, 'windup', 0, windup(0, seconds)) },
  {
    title: 'Lấy đà B',
    pose: (figure, seconds) =>
      hasTwoWindups(figure) ? foeFrame(figure, 'windup', 0, windup(2, seconds)) : null,
  },
]

const columnX = (index: number) => (index - (COLUMNS.length - 1) / 2) * COLUMN

export function mountFoes(section: HTMLElement, feedback: Feedback): void {
  const frame = section.querySelector<HTMLElement>('.frame')!
  const caption = el('p', { className: 'now' })
  const columnTitles = COLUMNS.map(({ title }, index) => {
    const node = el('span', { className: 'caption', textContent: title })
    node.style.left = `${(columnX(index) / WIDTH + 0.5) * 100}%`
    node.style.bottom = '4px'
    return node
  })
  let foe: FoeItem = FOE_ITEMS[0]!
  let element: ElementId = ELEMENTS[0]

  const show = () => {
    caption.textContent = `Đang xem: ${foe.name}, hành ${ELEMENT_NAMES[element]}`
    const twoWindups = figuresOf(foe.kind).some(({ figure }) => hasTwoWindups(figure))
    columnTitles[2]!.textContent = twoWindups ? COLUMNS[2]!.title : ''
  }

  const elements = choices(ELEMENTS.map((id) => [id, ELEMENT_NAMES[id]] as const), element, (chosen) => {
    element = chosen
    show()
  })
  const picker = choices(FOE_ITEMS.map((item) => [item, 'Xem'] as const), foe, (chosen) => {
    foe = chosen
    show()
  })

  section.querySelector('.controls')!.append('Hành: ', ...elements.buttons.values())
  frame.style.setProperty('--ratio', String(WIDTH / HEIGHT))
  frame.style.aspectRatio = `${WIDTH} / ${HEIGHT}`
  frame.append(caption, ...columnTitles)
  section.querySelector('.list')!.append(...FOE_ITEMS.map((item) =>
    el('div', { className: 'row' },
      el('strong', { textContent: item.name }), picker.buttons.get(item)!, markControl(feedback, item))))
  show()

  drawWhileSeen(section, frame, (canvas): Tick => {
    const host = createPhaserHost(canvas, framedCamera(WIDTH, HEIGHT), { drawsWithoutLostArt: true })
    const groups = ZONE_ITEMS.map(({ wave }) => `zone:${sceneOfWave(wave)}` as const)
    host.art.want(['common', ...groups])
    return (nowMs) => {
      const { layers } = host
      if (layers) {
        layers.backdrop.draw('square', 0, 0, WIDTH * 2, HEIGHT * 2, FLOOR_COLOR)
        const figures = figuresOf(foe.kind)
        const rows = figures.length > 1 ? TWO_ROW_FEET : ONE_ROW_FEET
        figures.forEach(({ figure, heightSu }, row) => {
          const look = {
            scarf: tintOf(SCARF_COLORS[element]),
            height: heightSu,
            flip: false,
            angle: 0,
            alpha: 1,
          }
          COLUMNS.forEach(({ pose }, index) => {
            const drawn = pose(figure, nowMs / 1000)
            if (!drawn || !arrived(host.art, drawn.sheet) || !arrived(host.art, drawn.mask)) return
            paintFoe(layers.figures, drawn, { x: columnX(index), y: rows[row]! }, look)
          })
        })
        host.step(nowMs, NO_SHAKE)
      }
      return {
        ready: layers !== null && groups.every((group) => settled(host.art, group)),
        notice: lostNotice(host.art.lostFiles, foeOwners),
      }
    }
  })
}

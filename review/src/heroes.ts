import { paintHero } from '../../src/art/figures/hero.ts'
import { heroArt } from '../../src/art/figures/heroArt.ts'
import { MOTION_FPS, type Dir } from '../../src/art/figures/motion.ts'
import { MOTION_FRAMES, type Motion } from '../../src/art/figures/types.ts'
import { createPhaserHost } from '../../src/battle/phaser/host.ts'
import { HERO_ITEMS } from './catalog.ts'
import { choices, el } from './dom.ts'
import type { Feedback } from './feedback.ts'
import { heroOwners, lostNotice } from './lostArt.ts'
import { markControl } from './marks.ts'
import { drawWhileSeen, framedCamera, NO_SHAKE, settled, type Tick } from './stage.ts'

const WIDTH = 720
const HEIGHT = 360
const COLUMN = 140
const ROW_FEET = [-30, 140]
const FLOOR_COLOR = 0x4a5246
const CAST_PAUSE_SECONDS = 0.4

const MOTIONS: readonly (readonly [Motion, string])[] = [
  ['idle', 'Đứng'],
  ['run', 'Chạy'],
  ['dash', 'Lướt'],
  ['cast', 'Ra chiêu'],
  ['runCast', 'Chạy và ra chiêu'],
]

const DIRECTIONS: readonly (readonly [Dir, string])[] = [
  [6, '↑ Lưng'],
  [7, '↗ Chéo lưng phải'],
  [0, '→ Phải'],
  [1, '↘ Chéo mặt phải'],
  [2, '↓ Mặt'],
  [3, '↙ Chéo mặt trái'],
  [4, '← Trái'],
  [5, '↖ Chéo lưng trái'],
]

const columnX = (index: number) => (index - (MOTIONS.length - 1) / 2) * COLUMN

const secondsFor = (motion: Motion, seconds: number) =>
  motion === 'cast' ? seconds % (MOTION_FRAMES.cast / MOTION_FPS.cast + CAST_PAUSE_SECONDS) : seconds

function label(text: string, x: number, y?: number): HTMLElement {
  const node = el('span', { className: 'caption', textContent: text })
  node.style.left = `${(x / WIDTH + 0.5) * 100}%`
  if (y === undefined) node.style.bottom = '1px'
  else node.style.top = `${(y / HEIGHT + 0.5) * 100}%`
  return node
}

export function mountHeroes(section: HTMLElement, feedback: Feedback): void {
  const frame = section.querySelector<HTMLElement>('.frame')!
  let aim: Dir = 2
  const direction = choices(DIRECTIONS, aim, (chosen) => {
    aim = chosen
  })
  section.querySelector('.controls')!.append('Hướng quay: ', ...direction.buttons.values())
  frame.style.setProperty('--ratio', String(WIDTH / HEIGHT))
  frame.style.aspectRatio = `${WIDTH} / ${HEIGHT}`
  frame.append(
    ...MOTIONS.map(([, name], index) => label(name, columnX(index))),
    ...HERO_ITEMS.map(({ name }, row) => label(name, 0, ROW_FEET[row]! - 135)),
  )
  section.querySelector('.list')!.append(...HERO_ITEMS.map((item) =>
    el('div', { className: 'row' }, el('strong', { textContent: item.name }), markControl(feedback, item))))

  drawWhileSeen(section, frame, (canvas): Tick => {
    const host = createPhaserHost(canvas, framedCamera(WIDTH, HEIGHT), { drawsWithoutLostArt: true })
    const groups = HERO_ITEMS.map(({ sect }) => `sect:${sect}` as const)
    host.art.want(['common', ...groups])
    return (nowMs) => {
      const { layers } = host
      if (layers) {
        layers.backdrop.draw('square', 0, 0, WIDTH * 2, HEIGHT * 2, FLOOR_COLOR)
        HERO_ITEMS.forEach(({ sect }, row) => {
          if (!host.art.has(`sect:${sect}`)) return
          MOTIONS.forEach(([motion], index) => {
            const pose = {
              aim,
              step: motion === 'run' || motion === 'runCast' ? 0 as const : null,
              motion,
              seconds: secondsFor(motion, nowMs / 1000),
              tier: 0 as const,
            }
            paintHero(layers.figures, heroArt(sect), pose, { x: columnX(index), y: ROW_FEET[row]! })
          })
        })
        host.step(nowMs, NO_SHAKE)
      }
      return {
        ready: layers !== null && groups.every((group) => settled(host.art, group)),
        notice: lostNotice(host.art.lostFiles, heroOwners),
      }
    }
  })
}

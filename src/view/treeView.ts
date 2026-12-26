import type { Scene } from 'phaser'
import { SLOT_KIND } from '../data/trees/types'
import type { ArtsSlotView, ArtsView } from './artsView'
import type { Box } from './focus'
import type { ButtonSpec } from './menu'
import { drawIcon, INK, TEXT, THEME, write } from './theme'
import { connector, laneLabelPoints, treeLayout } from './treeLayout'

export const SIDE_NAMES = ['chuột trái', 'chuột phải'] as const
const BOUND_LABELS = ['Chuột trái', 'Chuột phải'] as const
const LOCKED_BORDER_INSET = 3

export function drawTree(scene: Scene, { lanes, links }: ArtsView): void {
  const layout = treeLayout()
  for (const { from, to, open } of [...links].sort((a, b) => Number(a.open) - Number(b.open))) {
    for (const { x, y, w, h } of connector(layout[from], layout[to], open)) {
      scene.add.rectangle(x, y, w, h, open ? THEME.gold : THEME.goldDim).setOrigin(0)
    }
  }
  const points = laneLabelPoints()
  for (const lane of ['a', 'b'] as const) {
    write(scene, points[lane].x, points[lane].y, `Lối ${lanes[lane]}`, { color: INK.gold, originX: 0.5 })
  }
}

export function treeNode(slot: ArtsSlotView, selected: boolean, onPress: () => void): ButtonSpec {
  return {
    id: slot.slot,
    box: treeLayout()[slot.slot],
    label: slot.name,
    selected,
    onPress,
    face: (scene, { x, y, w, h }) => {
      const center = x + w / 2
      const name = twoLines(slot.name)
      const long = name !== slot.name
      drawNodeIcon(scene, slot, center, y + 18)
      write(scene, center, y + (long ? 34 : 39), name, { size: long ? TEXT.small : TEXT.body, originX: 0.5 })
      write(scene, center, y + 57, stateText(slot), { size: TEXT.small, color: stateColor(slot), originX: 0.5 })
      if (slot.bound !== null) {
        write(scene, center, y + 68, BOUND_LABELS[slot.bound], { size: TEXT.small, color: INK.gold, originX: 0.5 })
      }
      if (slot.canLearn) write(scene, x + 6, y + 3, '+', { size: TEXT.heading, color: INK.gold })
      if (slot.state === 'locked') markLocked(scene, { x, y, w, h })
    },
  }
}

function twoLines(name: string): string {
  const words = name.split(' ')
  return words.length > 3 ? `${words.slice(0, 2).join(' ')}\n${words.slice(2).join(' ')}` : name
}

function drawNodeIcon(scene: Scene, { slot, id, state }: ArtsSlotView, x: number, y: number): void {
  drawIcon(scene, SLOT_KIND[slot] === 'buff' ? 'squareBadge' : 'roundBadge', x, y, 32)
  drawIcon(scene, id, x, y, 24)
  if (state === 'locked') drawIcon(scene, 'lock', x + 12, y + 8, 14)
}

function markLocked(scene: Scene, { x, y, w, h }: Box): void {
  const inset = LOCKED_BORDER_INSET
  scene.add
    .rectangle(x + inset, y + inset, w - inset * 2, h - inset * 2)
    .setOrigin(0)
    .setStrokeStyle(1, THEME.locked)
}

function stateText({ state, rank }: ArtsSlotView): string {
  if (state === 'locked') return `Khóa · ${rank}`
  return state === 'maxed' ? `Tối đa ${rank}` : `Cấp ${rank}`
}

function stateColor({ state }: ArtsSlotView): string {
  return state === 'maxed' ? INK.gold : state === 'learned' ? INK.paper : INK.muted
}

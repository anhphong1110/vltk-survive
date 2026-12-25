import type { SlotId } from '../data/trees/types'
import type { Box } from './focus'

const NODE = { w: 72, h: 76 }
const COLUMNS = [8, 90, 172, 254, 336]
const LANES = { top: 40, middle: 126, bottom: 212, under: 246 }
const GOLD_EDGE = { open: 4, closed: 1.5 }

const node = (column: number, lane: keyof typeof LANES): Box => ({ x: COLUMNS[column], y: LANES[lane], ...NODE })

export function treeLayout(): Record<SlotId, Box> {
  return {
    root: node(0, 'middle'),
    sharedBuff: node(0, 'under'),
    skillA: node(1, 'top'),
    skillB: node(1, 'bottom'),
    buffA: node(2, 'top'),
    buffB: node(2, 'bottom'),
    perkA: node(3, 'top'),
    perkB: node(3, 'bottom'),
    ultimate: node(4, 'middle'),
  }
}

export function connector(from: Box, to: Box, open: boolean): Box[] {
  const thickness = open ? GOLD_EDGE.open : GOLD_EDGE.closed
  const half = thickness / 2
  const across = (x1: number, x2: number, y: number) => ({ x: x1, y: y - half, w: x2 - x1, h: thickness })
  const down = (y1: number, y2: number, x: number) => ({ x: x - half, y: Math.min(y1, y2), w: thickness, h: Math.abs(y2 - y1) })
  if (from.x === to.x) return [down(from.y + from.h, to.y, from.x + from.w / 2)]
  const start = from.y + from.h / 2
  const end = to.y + to.h / 2
  const middle = (from.x + from.w + to.x) / 2
  return [across(from.x + from.w, middle, start), down(start, end, middle), across(middle, to.x, end)]
}

export function laneLabelPoints(): { a: { x: number; y: number }; b: { x: number; y: number } } {
  const { skillA, skillB } = treeLayout()
  return {
    a: { x: skillA.x + skillA.w / 2, y: skillA.y - 13 },
    b: { x: skillB.x + skillB.w / 2, y: skillB.y + skillB.h + 6 },
  }
}

import type { Rect } from '../../sim/arena'
import { LINE_WIDTH } from '../../sim/telegraphs'
import { viewRect, type Telegraph, type World } from '../../sim/world'
import type { Arrow } from '../bossMarkers'

export type Zone = 'topLeft' | 'topCenter' | 'topRight' | 'bottom'

export type ZoneAlphas = Record<Zone, number>

const ZONES: Record<Zone, Rect> = {
  topLeft: { x: 0, y: 0, w: 230, h: 40 },
  topCenter: { x: 200, y: 0, w: 240, h: 50 },
  topRight: { x: 470, y: 0, w: 170, h: 40 },
  bottom: { x: 178, y: 314, w: 284, h: 46 },
}
const HIDDEN_ALPHA = 0.3
const HERO_FIGURE = { halfWidth: 16, above: 50, below: 10 }
const ARROW_REACH = 13

export function zoneAlphas(world: World, arrows: readonly Arrow[]): ZoneAlphas {
  const view = viewRect(world.hero)
  const onScreen = ({ x, y, w, h }: Rect) => ({ x: x - view.x, y: y - view.y, w, h })
  const { halfWidth, above, below } = HERO_FIGURE
  const hero = { x: world.hero.x - halfWidth, y: world.hero.y - above, w: halfWidth * 2, h: above + below }
  const important = [
    onScreen(hero),
    ...world.telegraphs.map((telegraph) => onScreen(bounds(telegraph))),
    ...arrows.map(({ x, y }) => ({ x: x - ARROW_REACH, y: y - ARROW_REACH, w: ARROW_REACH * 2, h: ARROW_REACH * 2 })),
  ]
  const alphaOf = (zone: Rect) => (important.some((rect) => intersects(zone, rect)) ? HIDDEN_ALPHA : 1)
  return {
    topLeft: alphaOf(ZONES.topLeft),
    topCenter: alphaOf(ZONES.topCenter),
    topRight: alphaOf(ZONES.topRight),
    bottom: alphaOf(ZONES.bottom),
  }
}

function bounds({ shape, x, y, size, angle }: Telegraph): Rect {
  if (shape === 'circle') return { x: x - size, y: y - size, w: size * 2, h: size * 2 }
  const endX = x + Math.cos(angle) * size
  const endY = y + Math.sin(angle) * size
  const half = LINE_WIDTH / 2
  return {
    x: Math.min(x, endX) - half,
    y: Math.min(y, endY) - half,
    w: Math.abs(endX - x) + LINE_WIDTH,
    h: Math.abs(endY - y) + LINE_WIDTH,
  }
}

function intersects(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
}

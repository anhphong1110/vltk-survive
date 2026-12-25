import type { Rect } from '../../sim/arena'
import { LINE_WIDTH } from '../../sim/telegraphs'
import { viewRect, type Telegraph, type World } from '../../sim/world'
import type { Arrow } from '../bossMarkers'
import { reachesCircle, reachesRect, reachesSegment, type Reach } from './reach'

export type Zone = 'topLeft' | 'topCenter' | 'bottom'

export type BackingAlphas = Record<Zone, number>

const ZONES: Record<Zone, Rect> = {
  topLeft: { x: 0, y: 0, w: 230, h: 40 },
  topCenter: { x: 200, y: 0, w: 240, h: 50 },
  bottom: { x: 178, y: 314, w: 284, h: 46 },
}
const SEE_THROUGH_ALPHA = 0.25
const EXIT_MARGIN = 12
const HERO_FIGURE = { halfWidth: 16, above: 50, below: 10 }
const ARROW_REACH = 13

export function createBackingFade(): (world: World, arrows: readonly Arrow[]) => BackingAlphas {
  const faded = new Set<Zone>()
  return (world, arrows) => {
    const reaches = importantThings(world, arrows)
    const alphaOf = (zone: Zone) => {
      const area = faded.has(zone) ? widened(ZONES[zone], EXIT_MARGIN) : ZONES[zone]
      const covered = reaches.some((reaching) => reaching(area))
      if (covered) faded.add(zone)
      else faded.delete(zone)
      return covered ? SEE_THROUGH_ALPHA : 1
    }
    return { topLeft: alphaOf('topLeft'), topCenter: alphaOf('topCenter'), bottom: alphaOf('bottom') }
  }
}

function importantThings(world: World, arrows: readonly Arrow[]): Reach[] {
  const view = viewRect(world.hero)
  const { halfWidth, above, below } = HERO_FIGURE
  const hero = { x: world.hero.x - view.x - halfWidth, y: world.hero.y - view.y - above, w: halfWidth * 2, h: above + below }
  return [
    reachesRect(hero),
    ...world.telegraphs.map((telegraph) => reachOf(telegraph, view)),
    ...arrows.map(({ x, y }) => reachesRect({ x: x - ARROW_REACH, y: y - ARROW_REACH, w: ARROW_REACH * 2, h: ARROW_REACH * 2 })),
  ]
}

function reachOf({ shape, x, y, size, angle }: Telegraph, view: Rect): Reach {
  const from = { x: x - view.x, y: y - view.y }
  if (shape === 'circle') return reachesCircle(from, size)
  const to = { x: from.x + Math.cos(angle) * size, y: from.y + Math.sin(angle) * size }
  return reachesSegment(from, to, LINE_WIDTH)
}

function widened({ x, y, w, h }: Rect, margin: number): Rect {
  return { x: x - margin, y: y - margin, w: w + margin * 2, h: h + margin * 2 }
}

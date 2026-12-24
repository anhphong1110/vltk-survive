import { BOSS_STATS, isBoss } from '../data/bosses'
import { waveDef } from '../data/waves'
import { clamp, type Point, type Rect } from '../sim/arena'
import type { World } from '../sim/world'

export interface Arrow extends Point {
  angle: number
}

const ARROW_MARGIN = 16

export function bossHealth({ wave, enemies }: World): { name: string; ratio: number } | null {
  const { boss } = waveDef(wave)
  if (!boss) return null
  const { name, hp, count } = BOSS_STATS[boss]
  const left = enemies.filter((enemy) => isBoss(enemy.kind)).reduce((total, enemy) => total + Math.max(enemy.hp, 0), 0)
  return { name, ratio: clamp(left / (hp * count), 0, 1) }
}

export function edgeArrow(view: Rect, target: Point & { radius: number }): Arrow | null {
  const x = target.x - view.x
  const y = target.y - view.y
  const { radius } = target
  if (x >= -radius && x <= view.w + radius && y >= -radius && y <= view.h + radius) return null
  const dx = x - view.w / 2
  const dy = y - view.h / 2
  const scale = Math.min((view.w / 2 - ARROW_MARGIN) / Math.abs(dx), (view.h / 2 - ARROW_MARGIN) / Math.abs(dy))
  return { x: view.w / 2 + dx * scale, y: view.h / 2 + dy * scale, angle: Math.atan2(dy, dx) }
}

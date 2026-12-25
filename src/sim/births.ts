import type { EnemyKind } from '../data/enemies'
import { countdown, type Point } from './arena'
import { spawnEnemy, type Enemy } from './enemies'
import type { World } from './world'

export interface Birth extends Point {
  kind: EnemyKind
  parentId: number
  remaining: number
  total: number
}

export function announceBirth(world: World, kind: EnemyKind, at: Point, parent: Enemy, warning: number): void {
  world.births.push({ kind, x: at.x, y: at.y, parentId: parent.id, remaining: warning, total: warning })
}

export function stepBirths(world: World): void {
  const due: Birth[] = []
  world.births = world.births.filter((birth) => {
    if (!world.enemies.some((enemy) => enemy.id === birth.parentId && !enemy.dead)) return false
    birth.remaining = countdown(birth.remaining)
    if (birth.remaining > 0) return true
    due.push(birth)
    return false
  })
  for (const birth of due) deliver(world, birth)
}

function deliver(world: World, { kind, x, y, parentId }: Birth): void {
  const child = spawnEnemy(world, kind, x, y)
  if (!child) return
  child.summonerId = parentId
  child.coins = 0
  child.exp = 0
  world.events.push({ type: 'birth', x, y })
}

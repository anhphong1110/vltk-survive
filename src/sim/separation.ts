import { ARENA, STEP, clamp, type Point } from './arena'
import type { Enemy } from './enemies'
import { paceOf } from './enemyBrains/movement'
import type { World } from './world'

const STIFFNESS = 0.1
const GOLDEN_ANGLE = 2.4

export function separateEnemies(world: World): void {
  const pushes = world.enemies.map((enemy) => pushOn(world, enemy))
  world.enemies.forEach((enemy, index) => shove(enemy, pushes[index]))
}

function pushOn(world: World, enemy: Enemy): Point {
  const push = { x: 0, y: 0 }
  if (enemy.dead) return push
  for (const other of world.grid.inCircle(enemy.x, enemy.y, enemy.radius)) {
    if (other === enemy) continue
    const dx = enemy.x - other.x
    const dy = enemy.y - other.y
    const distance = Math.hypot(dx, dy)
    const strength = (enemy.radius + other.radius - distance) * STIFFNESS
    const away = distance > 0 ? Math.atan2(dy, dx) : enemy.id * GOLDEN_ANGLE
    push.x += Math.cos(away) * strength
    push.y += Math.sin(away) * strength
  }
  return push
}

function shove(enemy: Enemy, push: Point): void {
  const length = Math.hypot(push.x, push.y)
  if (length === 0) return
  const ownPace = enemy.speed * paceOf(enemy) * STEP
  const scale = Math.min(length, ownPace) / length
  enemy.x = clamp(enemy.x + push.x * scale, 0, ARENA.w)
  enemy.y = clamp(enemy.y + push.y * scale, 0, ARENA.h)
}

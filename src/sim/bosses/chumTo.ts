import { CHUM_TO } from '../../data/bosses'
import { ENEMIES } from '../../data/enemies'
import { ARENA, clamp, countdown } from '../arena'
import { spawnEnemy, type Enemy } from '../enemies'
import { chase } from '../enemyBrains/movement'
import type { World } from '../world'

export function chumTo(world: World, jar: Enemy): void {
  chase(world, jar)
  jar.attackIn = countdown(jar.attackIn)
  if (jar.attackIn > 0) return
  jar.attackIn = CHUM_TO.interval
  breed(world, jar)
}

function breed(world: World, jar: Enemy): void {
  const alive = world.enemies.filter((enemy) => enemy.summonerId === jar.id && !enemy.dead).length
  const brood = Math.min(CHUM_TO.broodSize, CHUM_TO.broodLimit - alive)
  const away = Math.atan2(jar.y - world.hero.y, jar.x - world.hero.x)
  const gap = jar.radius + ENEMIES.chumTinh.radius
  for (let index = 0; index < brood; index++) {
    const angle = away + (index - (brood - 1) / 2) * CHUM_TO.broodSpread
    const x = clamp(jar.x + Math.cos(angle) * gap, 0, ARENA.w)
    const y = clamp(jar.y + Math.sin(angle) * gap, 0, ARENA.h)
    const child = spawnEnemy(world, 'chumTinh', x, y)
    if (!child) return
    child.summonerId = jar.id
    child.coins = 0
  }
}

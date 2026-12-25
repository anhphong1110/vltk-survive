import { TRAI_CHU } from '../../data/bosses'
import { ENEMIES } from '../../data/enemies'
import { ARENA, clamp, countdown } from '../arena'
import { announceBirth } from '../births'
import type { Enemy } from '../enemies'
import { chase } from '../enemyBrains/movement'
import type { World } from '../world'

export function traiChu(world: World, chief: Enemy): void {
  chase(world, chief)
  chief.attackIn = countdown(chief.attackIn)
  if (chief.attackIn > 0) return
  chief.attackIn = TRAI_CHU.interval
  breed(world, chief)
}

function breed(world: World, chief: Enemy): void {
  const alive = world.enemies.filter((enemy) => enemy.summonerId === chief.id && !enemy.dead).length
  const unborn = world.births.filter((birth) => birth.parentId === chief.id).length
  const brood = Math.min(TRAI_CHU.broodSize, TRAI_CHU.broodLimit - alive - unborn)
  const away = Math.atan2(chief.y - world.hero.y, chief.x - world.hero.x)
  const gap = chief.radius + ENEMIES.thoPhi.radius
  for (let index = 0; index < brood; index++) {
    const angle = away + (index - (brood - 1) / 2) * TRAI_CHU.broodSpread
    const x = clamp(chief.x + Math.cos(angle) * gap, 0, ARENA.w)
    const y = clamp(chief.y + Math.sin(angle) * gap, 0, ARENA.h)
    announceBirth(world, 'thoPhi', { x, y }, chief, TRAI_CHU.birthWarning)
  }
}

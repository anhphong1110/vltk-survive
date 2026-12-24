import { DRUM } from '../../data/enemies'
import type { Enemy } from '../enemies'
import type { World } from '../world'

export function moGo(world: World, drum: Enemy): void {
  for (const ally of world.enemies) {
    if (ally === drum || Math.hypot(ally.x - drum.x, ally.y - drum.y) > DRUM.reach) continue
    ally.haste = DRUM.haste
  }
}

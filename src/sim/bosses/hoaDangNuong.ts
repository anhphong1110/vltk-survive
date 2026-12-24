import { HOA_DANG, HOA_DANG_RING } from '../../data/bosses'
import { countdown } from '../arena'
import type { Enemy } from '../enemies'
import { keepDistance } from '../enemyBrains/movement'
import type { World } from '../world'
import { fireRing } from './ring'

export function hoaDangNuong(world: World, lady: Enemy): void {
  const distance = keepDistance(world, lady, HOA_DANG.nearest, HOA_DANG.farthest)
  lady.attackIn = countdown(lady.attackIn)
  if (lady.attackIn > 0 || distance > HOA_DANG.range) return
  lady.attackIn = HOA_DANG.interval
  fireRing(world, lady, HOA_DANG_RING)
}

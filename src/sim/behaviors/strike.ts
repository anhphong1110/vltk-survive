import { aimPoint } from '../aim'
import { newCast } from '../cast'
import { callSkyBolts } from '../echoes'
import { callHeavenMight } from '../manuals'
import { TARGET_REACH, landStrikes, screenPoints } from './landing'
import { announce, reach, spreadCentres, type CastFn } from './shared'
import { STRIKE_VARIANTS } from './strikeVariants'

const SCREEN_WIDE = ['thienHoa', 'thienKiep', 'lacVuDao']

export const castStrike: CastFn = (world, owned, def, level) => {
  const variant = owned.variant && STRIKE_VARIANTS[owned.variant]
  const cast = (variant || castPlainStrike)(world, owned, def, level)
  if (cast && def.id === 'thienKiep') callHeavenMight(world, owned)
  return cast
}

const castPlainStrike: CastFn = (world, owned, def, level) => {
  const wide = SCREEN_WIDE.includes(def.id) ? screenPoints(world, level.count) : null
  const points = wide?.points ?? spreadCentres([aimPoint(world, reach(world, TARGET_REACH))], level.count, level.radius)
  announce(world, owned, level.radius, points)
  const cast = newCast(wide?.view)
  landStrikes(world, owned, points, level.radius, cast)
  if (def.id === 'tranPhu') {
    for (const point of points) callSkyBolts(world, owned, point, cast)
  }
  return true
}

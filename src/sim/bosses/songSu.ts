import { SONG_SU } from '../../data/bosses'
import { ARENA, STEP, clamp, type Point } from '../arena'
import { CONTACT_INTERVAL, type Enemy } from '../enemies'
import { approach, chase } from '../enemyBrains/movement'
import { rush, startCharge } from '../enemyBrains/suTuDa'
import type { World } from '../world'

export function songSu(world: World, lion: Enemy): void {
  if (lion.charge) return rush(world, lion, lion.charge, SONG_SU)
  const phase = world.time % SONG_SU.period
  if (phase < SONG_SU.gather - STEP / 2) return gather(world, lion)
  if (phase >= SONG_SU.gather + SONG_SU.announceWindow) return chase(world, lion)
  startCharge(world, lion, Math.atan2(world.hero.y - lion.y, world.hero.x - lion.x), SONG_SU)
}

function gather(world: World, lion: Enemy): void {
  lion.contactCooldown = CONTACT_INTERVAL
  approach(lion, post(world.hero, lion.rank), 0, SONG_SU.leapSpeed)
}

function post(hero: Point, rank: number): Point {
  const offset = SONG_SU.postOffset
  const side = rank === 0 ? -1 : 1
  const inward = hero.x < ARENA.w / 2 ? 1 : -1
  const downward = hero.y < ARENA.h / 2 ? 1 : -1
  const againstSideWall = hero.x < offset || hero.x > ARENA.w - offset
  const dx = againstSideWall ? inward : side
  const dy = againstSideWall ? side : downward
  return { x: clamp(hero.x + dx * offset, 0, ARENA.w), y: clamp(hero.y + dy * offset, 0, ARENA.h) }
}

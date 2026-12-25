import type { Pose, Tier } from '../art/figures/hero'
import { face, MOTION_FPS, stride, type Dir } from '../art/figures/motion'
import { MOTION_FRAMES, type Motion } from '../art/figures/types'
import type { Point } from '../sim/arena'
import { isDashing } from '../sim/hero'
import type { World } from '../sim/world'

export const CAST_SECONDS = MOTION_FRAMES.cast / MOTION_FPS.cast

export function heroMotion({ dashing, moving, sinceCast }: { dashing: boolean; moving: boolean; sinceCast: number }): Motion {
  if (dashing) return 'dash'
  if (sinceCast < CAST_SECONDS) return moving ? 'runCast' : 'cast'
  return moving ? 'run' : 'idle'
}

export interface HeroPose {
  step(world: World): void
  pose(world: World, tier: Tier): Pose
}

export function createHeroPose(): HeroPose {
  let previous: Point | null = null
  let aim: Dir = 2
  let step: Dir | null = null
  let castAt = -Infinity

  return {
    step(world) {
      const { x, y } = world.hero
      aim = face(world.hero.aim.dir, aim)
      step = previous ? stride(previous, { x, y }, aim) : null
      previous = { x, y }
      if (world.events.some(({ type }) => type === 'cast')) castAt = world.time
    },
    pose(world, tier) {
      const sinceCast = world.time - castAt
      const motion = heroMotion({ dashing: isDashing(world.hero), moving: step !== null, sinceCast })
      return { aim, step, motion, seconds: motion === 'cast' ? sinceCast : world.time, tier }
    },
  }
}

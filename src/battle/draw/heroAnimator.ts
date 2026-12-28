import type { Pose } from '../../art/figures/hero.ts'
import { face, MOTION_FPS, stride, type Dir } from '../../art/figures/motion.ts'
import { MOTION_FRAMES, type Motion } from '../../art/figures/types.ts'
import type { HeroSnapshot } from '../../contracts/snapshot.ts'
import { toStage } from '../../shell/groundProjection.ts'
import { STILL_SU } from './interpolate.ts'

const CAST_MS = (MOTION_FRAMES.cast / MOTION_FPS.cast) * 1000

export interface HeroAnimator {
  update(hero: Readonly<HeroSnapshot>, nowMs: number): Pose
}

export function createHeroAnimator(): HeroAnimator {
  let cooldowns: Float32Array | null = null
  let castAt = Number.NEGATIVE_INFINITY
  let lastMs = 0
  let aim: Dir = 2

  const startedSkill = (current: Float32Array): boolean => {
    const previous = (cooldowns ??= Float32Array.from(current))
    let started = false
    for (let slot = 0; slot < current.length; slot++) {
      if (current[slot]! > previous[slot]!) started = true
      previous[slot] = current[slot]!
    }
    return started
  }

  return {
    update(hero, nowMs) {
      if (nowMs < lastMs) castAt = Number.NEGATIVE_INFINITY
      lastMs = nowMs
      if (startedSkill(hero.skillCooldownSeconds)) castAt = nowMs
      aim = face(toStage(Math.cos(hero.facingRadians), Math.sin(hero.facingRadians)), aim)
      const moving = Math.hypot(hero.x - hero.previousX, hero.z - hero.previousZ) > STILL_SU
      const step = moving ? stride(toStage(hero.previousX, hero.previousZ), toStage(hero.x, hero.z), aim) : null
      const castMs = nowMs - castAt
      const motion = heroMotion(hero.dashing, moving, castMs >= 0 && castMs < CAST_MS)
      return { aim, step, motion, seconds: (motion === 'cast' ? castMs : nowMs) / 1000, tier: 0 }
    },
  }
}

function heroMotion(dashing: boolean, moving: boolean, casting: boolean): Motion {
  if (dashing) return 'dash'
  if (casting) return moving ? 'runCast' : 'cast'
  return moving ? 'run' : 'idle'
}

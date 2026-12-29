import { legsKey } from './hero.ts'
import type { HeroRig } from './heroArt.ts'
import { frame, type Dir } from './motion.ts'

const STAFF_BEHIND: ReadonlySet<Dir> = new Set<Dir>([4, 5, 6, 7])

export const TRUONG_CO: HeroRig = {
  sect: 'huyenLoi',
  strideSuPerCycle: 137,
  hipAboveFeet: 48,
  scale: 1,
  keys(pose) {
    const { aim, motion, tier } = pose
    const index = frame(motion, pose.seconds)
    const lower = `lower/${aim}/${legsKey(pose, index)}`
    const upper = `upper/${aim}/${motion}/${index}`
    const staff = `staff/${aim}/${motion}/${index}/${tier}`
    return STAFF_BEHIND.has(aim) ? [lower, staff, upper] : [lower, upper, staff]
  },
}

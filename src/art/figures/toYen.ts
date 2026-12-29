import { isRunning, legsKey } from './hero.ts'
import type { HeroRig } from './heroArt.ts'
import { frame } from './motion.ts'

export const TO_YEN: HeroRig = {
  sect: 'lietHoa',
  strideSuPerCycle: 211,
  hipAboveFeet: 55.5,
  scale: 0.5,
  keys(pose) {
    const { aim, motion, step } = pose
    const index = frame(motion, pose.seconds)
    const upper = `upper/${aim}/${motion}/${index}`
    return [
      `lower/${aim}/${legsKey(pose, index)}`,
      isRunning(motion) && step !== null ? `${upper}@${step}` : upper,
      `weapon/${aim}/${motion}/${index}`,
    ]
  },
}

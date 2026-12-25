import type { Figure } from '../art/figures/types'
import type { Point } from '../sim/arena'
import type { Target } from '../sim/world'
import { foeFigure } from './sprites'

const CHEST_SHARE = 0.65

export const chestLift = ({ feet, tall }: Figure) => CHEST_SHARE * tall - feet

export const headLift = ({ feet, tall }: Figure) => tall - feet

export const chestOf = ({ x, y, kind }: Target, hero: Figure): Point => ({ x, y: y - chestLift(kind ? foeFigure(kind) : hero) })

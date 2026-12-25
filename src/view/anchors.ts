import type { Figure } from '../art/figures/types'

const CHEST_SHARE = 0.65

const feetOffset = ({ feetY, originY, height }: Figure) => feetY - originY * height

export const chestLift = (figure: Figure) => CHEST_SHARE * figure.tall - feetOffset(figure)

export const headLift = (figure: Figure) => figure.tall - feetOffset(figure)

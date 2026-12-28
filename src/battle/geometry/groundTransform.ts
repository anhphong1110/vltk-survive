import { DEPTH_SCALE } from '../../shell/groundProjection.ts'

export type GroundMatrix = { spin: number; scaleX: number; scaleY: number; tilt: number }

const QUARTER_TURN = Math.PI / 2

export function groundMatrix(facing: number, scaleAlong: number, scaleAcross: number): GroundMatrix {
  const cos = Math.cos(facing)
  const sin = Math.sin(facing)
  const xx = cos * scaleAlong
  const xy = -sin * scaleAcross
  const yx = DEPTH_SCALE * sin * scaleAlong
  const yy = DEPTH_SCALE * cos * scaleAcross
  const mean = Math.hypot((xx + yy) / 2, (yx - xy) / 2)
  const spread = Math.hypot((xx - yy) / 2, (yx + xy) / 2)
  const sum = Math.atan2((yx - xy) / 2, (xx + yy) / 2)
  const difference = Math.atan2((yx + xy) / 2, (xx - yy) / 2)
  return smallestTilt({
    spin: (sum + difference) / 2,
    scaleX: mean + spread,
    scaleY: mean - spread,
    tilt: (sum - difference) / 2,
  })
}

function smallestTilt({ spin, scaleX, scaleY, tilt }: GroundMatrix): GroundMatrix {
  const turns = Math.round(tilt / QUARTER_TURN)
  const swapped = turns % 2 !== 0
  return {
    spin: spin + turns * QUARTER_TURN,
    scaleX: swapped ? scaleY : scaleX,
    scaleY: swapped ? scaleX : scaleY,
    tilt: tilt - turns * QUARTER_TURN,
  }
}

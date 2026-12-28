export const DEPTH_SCALE = 0.69

export interface GroundPoint {
  x: number
  z: number
}

export function stageAngleOfGround(groundAngleRadians: number): number {
  return Math.atan2(Math.sin(groundAngleRadians) * DEPTH_SCALE, Math.cos(groundAngleRadians))
}

export function screenAngleOfGround(groundAngleRadians: number): number {
  return -stageAngleOfGround(groundAngleRadians)
}

export function toStage(x: number, z: number): { x: number; y: number } {
  return { x, y: z * DEPTH_SCALE }
}

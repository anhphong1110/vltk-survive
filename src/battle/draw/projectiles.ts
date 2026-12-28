import { ELEMENT_COLORS } from '../../art/palette.ts'
import { ELEMENTS } from '../../contracts/elements.ts'
import type { ProjectileBuffer, WorldSnapshot } from '../../contracts/snapshot.ts'
import { DEPTH_SCALE, stageAngleOfGround } from '../../shell/groundProjection.ts'
import type { BattleLayers } from '../layers.ts'
import { interpolate } from './interpolate.ts'
import { HOSTILE_COLOR, INK } from './palette.ts'

const MIN_SIZE_SU = 5
const HERO_FLIGHT_SU = 25
const HOSTILE_FLIGHT_SU = 30
const PULSE_DEPTH = 0.1
const PULSE_RATE = 0.012
const SHADOW_COLOR = 0x000000
const ELEMENT_TINTS = ELEMENTS.map((element) => ELEMENT_COLORS[element])

export function drawProjectiles(
  layers: BattleLayers,
  world: Readonly<WorldSnapshot>,
  alpha: number,
  nowMs: number,
  skip?: ReadonlySet<number>,
): void {
  const { projectiles } = world
  for (let slot = 0; slot < projectiles.count; slot++) {
    const radius = projectiles.radius[slot]!
    if (projectiles.passive[slot] && radius === 0) continue
    if (skip?.has(projectiles.uid[slot]!)) continue
    const x = interpolate(projectiles.previousX[slot]!, projectiles.x[slot]!, alpha)
    const groundY = interpolate(projectiles.previousZ[slot]!, projectiles.z[slot]!, alpha) * DEPTH_SCALE
    const size = Math.max(radius, MIN_SIZE_SU)
    if (projectiles.hostile[slot]) {
      const pulse = 1 + PULSE_DEPTH * Math.sin(nowMs * PULSE_RATE + projectiles.uid[slot]!)
      drawHostile(layers, projectiles, slot, x, groundY, size * pulse)
    } else {
      drawHeroShot(layers, projectiles, slot, x, groundY - HERO_FLIGHT_SU, size)
    }
  }
}

function drawHeroShot(layers: BattleLayers, shots: ProjectileBuffer, slot: number, x: number, y: number, size: number): void {
  const color = ELEMENT_TINTS[shots.elementIndex[slot]!]!
  const angle = stageAngleOfGround(shots.facingRadians[slot]!)
  layers.projectiles.draw('glow', x, y, size * 4, size * 4, color, 0.55)
  layers.projectiles.draw('diamond', x, y, size * 3.6, size * 1.8, color, 1, angle)
}

function drawHostile(layers: BattleLayers, shots: ProjectileBuffer, slot: number, x: number, groundY: number, size: number): void {
  const y = groundY - HOSTILE_FLIGHT_SU
  const angle = stageAngleOfGround(shots.facingRadians[slot]!)
  layers.shadows.draw('disc', x, groundY, size * 2.4, size * 2.4 * DEPTH_SCALE, SHADOW_COLOR, 0.4)
  layers.hostileShots.draw('diamond', x, y, size * 4.2, size * 2.8, INK, 1, angle)
  layers.hostileShots.draw('diamond', x, y, size * 3.4, size * 2, HOSTILE_COLOR, 1, angle)
  layers.hostileShots.draw('disc', x, y, size, size, ELEMENT_TINTS[shots.elementIndex[slot]!]!)
}

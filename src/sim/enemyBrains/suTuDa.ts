import { LION } from '../../data/enemies'
import { ARENA, STEP, clamp, countdown } from '../arena'
import { damageHero } from '../combat'
import { CONTACT_INTERVAL, type Enemy } from '../enemies'
import { isDashing } from '../hero'
import { lineTouches, releaseHeldTelegraphs, spawnTelegraph, type Telegraph } from '../telegraphs'

import type { World } from '../world'
import { chase, paceOf } from './movement'

export interface Charge {
  line: Pick<Telegraph, 'x' | 'y' | 'angle' | 'size'>
  windup: number
  travelled: number
  landed: boolean
}

export type ChargeStyle = Pick<typeof LION, 'warning' | 'chargeLength' | 'chargeSpeed' | 'chargeDamage' | 'cooldown'>

export function suTuDa(world: World, enemy: Enemy): void {
  if (enemy.charge) return rush(world, enemy, enemy.charge, LION)
  enemy.attackIn = countdown(enemy.attackIn)
  const distance = Math.hypot(world.hero.x - enemy.x, world.hero.y - enemy.y)
  if (enemy.attackIn > 0 || distance > LION.triggerRange) return chase(world, enemy)
  startCharge(world, enemy, Math.atan2(world.hero.y - enemy.y, world.hero.x - enemy.x), LION)
}

export function startCharge(world: World, enemy: Enemy, angle: number, style: ChargeStyle): void {
  const { x, y, size, total } = spawnTelegraph(world, {
    shape: 'line',
    x: enemy.x,
    y: enemy.y,
    angle,
    size: style.chargeLength,
    duration: style.warning,
    attacker: enemy,
    held: true,
  })
  enemy.charge = { line: { x, y, angle, size }, windup: total, travelled: 0, landed: false }
}

export function rush(world: World, enemy: Enemy, charge: Charge, style: ChargeStyle): void {
  charge.windup = countdown(charge.windup)
  if (charge.windup > 0) return
  const { line, travelled } = charge
  const reached = Math.min(travelled + style.chargeSpeed * paceOf(enemy) * STEP, line.size)
  charge.travelled = reached
  enemy.x = clamp(line.x + Math.cos(line.angle) * reached, 0, ARENA.w)
  enemy.y = clamp(line.y + Math.sin(line.angle) * reached, 0, ARENA.h)
  enemy.contactCooldown = CONTACT_INTERVAL
  if (reached === line.size) {
    enemy.charge = null
    enemy.attackIn = style.cooldown
    releaseHeldTelegraphs(world, enemy)
  }
  if (charge.landed || isDashing(world.hero) || !lineTouches(line, world.hero, travelled, reached)) return
  charge.landed = true
  damageHero(world, style.chargeDamage, enemy)
}

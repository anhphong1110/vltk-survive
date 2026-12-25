import type { SkillDef, SkillLevel } from '../../data/types'
import type { OwnedSkill } from '../../rules/build'
import type { Point } from '../arena'
import { buffBonus } from '../buffs'
import type { Enemy } from '../enemies'
import { neigongOf } from '../neigong'
import type { Target, World } from '../world'

export type CastFn = (world: World, owned: OwnedSkill, def: SkillDef, level: SkillLevel) => boolean

export function castInterval(world: World, level: SkillLevel): number {
  const bonus = (neigongOf(world).attackSpeedBonus?.(world) ?? 0) + buffBonus(world, 'attackSpeed')
  const attackSpeed = world.build.stats.attackSpeed + bonus
  return (level.cooldown * 100) / attackSpeed
}

export function reach(world: World, distance: number): number {
  return (distance * world.build.stats.range) / 100
}

export function nearest(world: World, from: Point, radius: number): Enemy[] {
  const gap = (enemy: Enemy) => (enemy.x - from.x) ** 2 + (enemy.y - from.y) ** 2
  return world.grid.inCircle(from.x, from.y, radius).sort((a, b) => gap(a) - gap(b))
}

export function spreadCentres(targets: readonly Point[], count: number, spacing: number): Point[] {
  const centres: Point[] = []
  for (const { x, y } of targets) {
    if (centres.length === count) break
    if (centres.every((centre) => Math.hypot(centre.x - x, centre.y - y) > spacing)) centres.push({ x, y })
  }
  const distinct = centres.length
  for (let extra = 0; centres.length < count && distinct > 0; extra++) {
    const base = centres[extra % distinct]
    const angle = extra * 2.4
    centres.push({ x: base.x + Math.cos(angle) * spacing, y: base.y + Math.sin(angle) * spacing })
  }
  return centres
}

export function announce(world: World, owned: OwnedSkill, radius: number, points: Target[]): void {
  const { x, y } = world.hero
  const { skillId, level, variant } = owned
  world.events.push({ type: 'cast', skillId, level, variant, x, y, radius, points: points.map(({ x, y, kind }) => ({ x, y, kind })) })
}

import { isBoss } from '../data/bosses'
import { VARIANT_COOLDOWN, VARIANT_DAMAGE, VARIANT_TUNING } from '../data/variants'
import type { OwnedSkill } from '../rules/build'
import { ARENA, clamp } from './arena'
import { nearest } from './behaviors/shared'
import { queueBlast } from './blasts'
import { newCast, type Cast } from './cast'
import type { Enemy } from './enemies'
import { releaseWhere } from './pool'
import type { World } from './world'

const MARK_TRIGGERS = ['tranPhu', 'loiTrong']

export const damageScaleOf = ({ variant }: OwnedSkill) => (variant ? VARIANT_DAMAGE[variant] : 1)

export const cooldownScaleOf = ({ variant }: OwnedSkill) => (variant && VARIANT_COOLDOWN[variant]) || 1

export function radiusScaleOf({ variant }: OwnedSkill): number {
  if (variant === 'hutVao' || variant === 'hoThe') return VARIANT_TUNING[variant].radiusScale
  return 1
}

export function markEnemy(enemy: Enemy): void {
  if (!enemy.dead) enemy.markTime = VARIANT_TUNING.loiAn.duration
}

export function detonateMark(world: World, enemy: Enemy, trigger: OwnedSkill, cast?: Cast | null): void {
  if (enemy.markTime === 0 || !MARK_TRIGGERS.includes(trigger.skillId)) return
  enemy.markTime = 0
  const sealer = world.skills.find((skill) => skill.variant === 'loiAn')
  if (!sealer) return
  const { blastRadius, blastScale } = VARIANT_TUNING.loiAn
  const claims = cast ? (cast.seal ??= newCast(cast.bounds)) : newCast()
  queueBlast(world, { x: enemy.x, y: enemy.y, radius: blastRadius, skill: sealer, scale: blastScale, cast: claims, burst: true })
}

export function shapeWave(world: World, owned: OwnedSkill, targets: readonly Enemy[], radius: number): void {
  if (owned.variant === 'hutVao') pullIn(world, targets)
  if (owned.variant === 'hoThe') brace(world, radius)
}

function pullIn(world: World, targets: readonly Enemy[]): void {
  const { hero } = world
  const { distance, keep } = VARIANT_TUNING.hutVao
  for (const enemy of targets) {
    const gap = Math.hypot(hero.x - enemy.x, hero.y - enemy.y)
    if (isBoss(enemy.kind) || gap <= keep) continue
    const share = Math.min(distance, gap - keep) / gap
    enemy.x = clamp(enemy.x + (hero.x - enemy.x) * share, 0, ARENA.w)
    enemy.y = clamp(enemy.y + (hero.y - enemy.y) * share, 0, ARENA.h)
  }
  world.grid.rebuild(world.enemies)
}

function brace(world: World, radius: number): void {
  const { x, y } = world.hero
  world.hero.braceTime = VARIANT_TUNING.hoThe.duration
  releaseWhere(world.shots, world.pools.shots, (shot) => shot.owner === 'enemy' && Math.hypot(shot.x - x, shot.y - y) <= radius)
}

export function returningHop(world: World, from: Enemy, hop: number, visited: ReadonlySet<Enemy>): Enemy | undefined {
  const near = nearest(world, from, hop).filter((enemy) => !enemy.dead)
  return near.find((enemy) => !visited.has(enemy)) ?? near.find((enemy) => enemy !== from) ?? (from.dead ? undefined : from)
}

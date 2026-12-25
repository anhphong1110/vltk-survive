import { isBoss } from '../data/bosses'
import { MANUAL_TUNING } from '../data/manuals'
import { skillById } from '../data/skills'
import type { OwnedSkill } from '../rules/build'
import type { Point } from './arena'
import { seenFrom } from './behaviors/landing'
import { announce, nearest, reach } from './behaviors/shared'
import { isRepeat, newCast, type Cast } from './cast'
import { damageEnemy, healHero, knockback, strikeEnemy } from './combat'
import type { Enemy } from './enemies'
import { placeField } from './fields'
import { isDashing } from './hero'
import { applyStatus } from './statuses'
import { markEnemy, pullIn, radiusScaleOf } from './variants'
import type { World } from './world'

export interface ManualState {
  hits: number
  touches: Map<number, Touch>
  trail: { cast: Cast; x: number; y: number } | null
  charge: { enemyId: number; count: number } | null
  reliefReadyAt: number
}

interface Touch {
  skillId: string
  time: number
  readyAt: number
}

export interface PrimaryHit {
  skill: OwnedSkill
  amount: number
  crit: boolean
}

export const createManualState = (): ManualState => ({
  hits: 0,
  touches: new Map(),
  trail: null,
  charge: null,
  reliefReadyAt: 0,
})

export function chargeChain(world: World, skill: OwnedSkill, first: Enemy | undefined, dealt: number): void {
  if (!world.build.manuals.includes('tuDien') || skill.skillId !== 'lienLoi' || isRepeat(skill)) return
  const { manual } = world
  if (!first) {
    manual.charge = null
    return
  }
  const { every, scale } = MANUAL_TUNING.tuDien
  const count = manual.charge?.enemyId === first.id ? manual.charge.count + 1 : 1
  manual.charge = count < every ? { enemyId: first.id, count } : null
  if (count === every) zap(world, first, dealt * scale)
}

export function raiseWard(world: World, skill: OwnedSkill, targets: readonly Enemy[]): void {
  if (!world.build.manuals.includes('loiCuong') || skill.skillId !== 'loiTrong' || isRepeat(skill)) return
  const { crowd, share, duration } = MANUAL_TUNING.loiCuong
  if (targets.length < crowd && !targets.some((enemy) => isBoss(enemy.kind))) return
  world.hero.ward = share * world.hero.maxHp
  world.hero.wardTime = duration
}

export function slowAround(world: World, skill: OwnedSkill, { x, y }: Point): void {
  if (!world.build.manuals.includes('phuDan') || skill.skillId !== 'tranPhu' || isRepeat(skill)) return
  const { radius, power } = MANUAL_TUNING.phuDan
  for (const enemy of world.grid.inCircle(x, y, radius)) applyStatus(enemy, 'slow', power)
}

export function callHeavenMight(world: World, skill: OwnedSkill): void {
  if (!world.build.manuals.includes('thienUy') || skill.skillId !== 'thienKiep' || isRepeat(skill)) return
  const [target] = seenFrom(world).seen.sort((a, b) => b.hp - a.hp)
  if (!target) return
  world.events.push({ type: 'skyBolt', x: target.x, y: target.y, kind: target.kind })
  strikeEnemy(world, target, { skill, damage: 0, scale: MANUAL_TUNING.thienUy.scale, secondary: true })
}

export function relieve(world: World): void {
  const { hero, manual, build } = world
  const missing = hero.maxHp - hero.hp
  if (!build.manuals.includes('duLuc') || world.time < manual.reliefReadyAt || missing <= 0) return
  const { share, cooldown } = MANUAL_TUNING.duLuc
  manual.reliefReadyAt = world.time + cooldown
  healHero(world, missing * share)
}

export function triggerManuals(world: World, enemy: Enemy, hit: PrimaryHit): void {
  const { manuals } = world.build
  if (manuals.includes('diHoa')) passMark(world, enemy)
  if (manuals.includes('nguLoi')) countThunder(world, enemy, hit.amount)
  if (manuals.includes('vanQuan') && hit.crit) splitBolt(world, enemy, hit.amount)
  if (manuals.includes('thienNhan')) uniteSkills(world, enemy, hit)
}

function zap(world: World, enemy: Enemy, amount: number): void {
  enemy.lastHit = amount
  damageEnemy(world, enemy, amount, false)
}

function living(world: World, from: Enemy, radius: number): Enemy[] {
  return nearest(world, from, radius).filter((enemy) => !enemy.dead && enemy !== from)
}

function countThunder(world: World, enemy: Enemy, amount: number): void {
  const { every, scale, reach: range } = MANUAL_TUNING.nguLoi
  world.manual.hits += 1
  if (world.manual.hits % every !== 0) return
  const target = enemy.dead ? living(world, enemy, range)[0] : enemy
  if (!target) return
  world.events.push({ type: 'skyBolt', x: target.x, y: target.y, kind: target.kind })
  zap(world, target, amount * scale)
}

function splitBolt(world: World, enemy: Enemy, amount: number): void {
  const { targets, reach: range, scale } = MANUAL_TUNING.vanQuan
  const struck = living(world, enemy, range).slice(0, targets)
  if (struck.length === 0) return
  pushArc(world, enemy, struck)
  for (const target of struck) zap(world, target, amount * scale)
}

function pushArc(world: World, from: Enemy, targets: readonly Enemy[]): void {
  const spot = ({ x, y, kind }: Enemy) => ({ x, y, kind })
  world.events.push({ type: 'arc', ...spot(from), points: targets.map(spot) })
}

function uniteSkills(world: World, enemy: Enemy, { skill, amount }: PrimaryHit): void {
  const { window, cooldown, radius, scale } = MANUAL_TUNING.thienNhan
  const touch = world.manual.touches.get(enemy.id)
  const readyAt = touch?.readyAt ?? 0
  const united = touch && touch.skillId !== skill.skillId && world.time - touch.time <= window && world.time >= readyAt
  world.manual.touches.set(enemy.id, { skillId: skill.skillId, time: world.time, readyAt: united ? world.time + cooldown : readyAt })
  if (!united) return
  const { x, y } = enemy
  world.events.push({ type: 'explosion', x, y, radius, skillId: skill.skillId, level: skill.level, hostile: false })
  for (const target of world.grid.inCircle(x, y, radius)) zap(world, target, amount * scale)
}

function passMark(world: World, victim: Enemy): void {
  if (!victim.dead || victim.markTime === 0) return
  victim.markTime = 0
  const heir = living(world, victim, MANUAL_TUNING.diHoa.reach).find((other) => other.markTime === 0)
  if (!heir) return
  markEnemy(heir)
  pushArc(world, victim, [heir])
}

export function stepDashTrail(world: World): void {
  const { manuals } = world.build
  const [root] = world.skills
  if (!manuals.includes('phongLoiBo') || !root) return
  const { hero, manual } = world
  if (!isDashing(hero)) {
    manual.trail = null
    return
  }
  const { radius, spacing, duration } = MANUAL_TUNING.phongLoiBo
  const last = manual.trail
  if (last && Math.hypot(hero.x - last.x, hero.y - last.y) < spacing) return
  manual.trail = { cast: last?.cast ?? newCast(), x: hero.x, y: hero.y }
  placeField(world, { kind: 'spark', skill: root, x: hero.x, y: hero.y, radius, remaining: duration, cast: manual.trail.cast })
}

export function queueReverseWave(world: World, skill: OwnedSkill): void {
  if (!world.build.manuals.includes('amDuong') || isRepeat(skill)) return
  const { delay, scale } = MANUAL_TUNING.amDuong
  world.echoes.push({ skill, delay, scale, reverse: true })
}

export function reverseWave(world: World, skill: OwnedSkill, scale: number): void {
  const radius = reach(world, skillById(skill.skillId).levels[skill.level - 1].radius) * radiusScaleOf(skill)
  const outward = skill.variant === 'hutVao'
  announce(world, { ...skill, variant: outward ? 'dayRa' : 'hutVao' }, radius, [world.hero])
  const targets = nearest(world, world.hero, radius)
  const cast = newCast()
  if (outward) {
    for (const enemy of targets) knockback(world, enemy, cast)
    world.grid.rebuild(world.enemies)
  } else {
    pullIn(world, targets)
  }
  for (const { id } of targets) cast.pushed.add(id)
  for (const enemy of targets) strikeEnemy(world, enemy, { skill, cast, damage: 0, scale, secondary: true })
}

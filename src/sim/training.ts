import { ARENA, countdown, isInside, type Point } from './arena'
import { spawnEnemy, type Enemy } from './enemies'
import { createGearState } from './gearEffects'
import { boundBuffs, loadoutOf } from './loadout'
import type { Run } from './run'
import { shieldCapacity } from './shield'
import { readySlot, type BuffLoadout } from '../rules/buffs'
import type { OwnedSkill } from '../rules/build'
import type { World } from './world'

export interface TrainingPost {
  still: boolean
  column: number
  enemyId: number
  wait: number
}

const POSTS_PER_KIND = 5
const DUMMY_HP = 200
const RUNNER_DAMAGE = 4
const RESPAWN_DELAY = 1.5
const STILL_ROW = { distance: 120, spacing: 40 }
const RUNNER_DISTANCE = 240
const ARENA_BOUNDS = { x: 0, y: 0, w: ARENA.w, h: ARENA.h }

export function trainingPosts(): TrainingPost[] {
  return [true, false].flatMap((still) =>
    Array.from({ length: POSTS_PER_KIND }, (_, column) => ({ still, column, enemyId: 0, wait: 0 })),
  )
}

export function stepTraining(world: World): void {
  revive(world)
  for (const post of world.training ?? []) {
    const living = world.enemies.find((enemy) => enemy.id === post.enemyId && !enemy.dead)
    if (living) {
      if (post.still) Object.assign(living, stillSpot(post.column))
      post.wait = RESPAWN_DELAY
      continue
    }
    post.wait = countdown(post.wait)
    if (post.wait > 0) continue
    post.enemyId = spawnDummy(world, post)?.id ?? 0
    post.wait = RESPAWN_DELAY
  }
}

export function syncLoadout(world: World, run: Run): void {
  const { tree, skills, build } = loadoutOf(run)
  syncSkills(world, skills)
  world.build = build
  syncBuffs(world, boundBuffs(run, tree))
  refit(world)
}

function refit(world: World): void {
  const { hero, build } = world
  hero.hp = hero.maxHp = build.stats.hp
  hero.shield = shieldCapacity(world)
  hero.ward = 0
  hero.swiftTime = 0
  world.gear = createGearState()
}

function revive(world: World): void {
  if (world.status !== 'dead') return
  world.status = 'fighting'
  world.hero.hp = world.hero.maxHp
}

function spawnDummy(world: World, post: TrainingPost): Enemy | null {
  const { x, y } = post.still ? stillSpot(post.column) : runnerSpot(world)
  const dummy = spawnEnemy(world, 'thoPhi', x, y)
  if (!dummy) return null
  dummy.hp = dummy.maxHp = DUMMY_HP
  dummy.coins = dummy.exp = 0
  dummy.damage = post.still ? 0 : RUNNER_DAMAGE
  if (post.still) {
    dummy.speed = 0
    dummy.contactCooldown = Number.POSITIVE_INFINITY
  }
  return dummy
}

function stillSpot(column: number): Point {
  const offset = column - (POSTS_PER_KIND - 1) / 2
  return { x: ARENA.w / 2 + offset * STILL_ROW.spacing, y: ARENA.h / 2 - STILL_ROW.distance }
}

function runnerSpot({ hero, rng }: World): Point {
  let spot: Point
  do {
    const angle = rng.next() * Math.PI * 2
    spot = { x: hero.x + Math.cos(angle) * RUNNER_DISTANCE, y: hero.y + Math.sin(angle) * RUNNER_DISTANCE }
  } while (!isInside(ARENA_BOUNDS, spot))
  return spot
}

function syncSkills(world: World, skills: OwnedSkill[]): void {
  const carried = new Map(world.skills.map((skill, slot) => [skill.skillId, { skill, cooldown: world.cooldowns[slot] }]))
  const synced = skills.map(({ skillId, level, variant }) => {
    const current = carried.get(skillId)
    if (!current) return { skill: { skillId, level, variant }, cooldown: 0 }
    if (current.skill.variant !== variant) world.fields = world.fields.filter((field) => field.skill !== current.skill)
    Object.assign(current.skill, { level, variant })
    return current
  })
  world.skills = synced.map(({ skill }) => skill)
  world.cooldowns = synced.map(({ cooldown }) => cooldown)
  const stillLearned = ({ skill }: { skill: OwnedSkill }) => world.skills.includes(skill)
  world.orbits = world.orbits.filter(stillLearned)
  world.summons = world.summons.filter(stillLearned)
  world.guards = world.guards.filter(stillLearned)
  world.echoes = world.echoes.filter(stillLearned)
  world.fields = world.fields.filter(stillLearned)
  if (!world.skills.some((skill) => skill.variant === 'loiAn')) {
    for (const enemy of world.enemies) enemy.markTime = 0
  }
}

function syncBuffs(world: World, [left, right]: BuffLoadout): void {
  const carried = world.buffs
  const slotFor = (choice: BuffLoadout[number]) => {
    if (!choice) return null
    const current = carried.find((slot) => slot?.id === choice.id)
    return current ? { ...current, level: choice.level } : readySlot(choice)
  }
  world.buffs = [slotFor(left), slotFor(right)]
}

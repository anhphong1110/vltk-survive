import { BOSS_RULES, BOSS_STATS } from '../data/bosses'
import { ENEMIES, type EnemyKind } from '../data/enemies'
import { spawnMix, waveDef, type BossId } from '../data/waves'
import type { Rng } from '../rules/rng'
import { ARENA, STEP, viewRect, type Point, type Rect } from './arena'
import { hasRoom, spawnBoss, spawnEnemy } from './enemies'
import type { World } from './world'

export const OPENING_SPAWN_BUDGET = 8
const GROUP_SPREAD = 30

export function spawnEnemies(world: World): void {
  const budget = world.spawnBudget + waveDef(world.wave).spawnRate * STEP
  world.spawnBudget = Math.min(budget, OPENING_SPAWN_BUDGET)
  while (world.spawnBudget >= 1 && hasRoom(world)) spawnGroup(world)
}

export function spawnBosses(world: World, id: BossId): void {
  const { count, radius } = BOSS_STATS[id]
  const view = viewRect(world.hero)
  const widened = { x: view.x - radius, y: view.y - radius, w: view.w + radius * 2, h: view.h + radius * 2 }
  for (let rank = 0; rank < count; rank++) {
    const { x, y } = pointOutside(widened, world.rng)
    spawnBoss(world, id, x, y).rank = rank
  }
}

function spawnGroup(world: World): void {
  const kind = pickKind(world)
  const view = viewRect(world.hero)
  const anchor = pointOutside(view, world.rng)
  for (let member = 0; member < ENEMIES[kind].groupSize && hasRoom(world); member++) {
    const near = {
      x: anchor.x + (world.rng.next() * 2 - 1) * GROUP_SPREAD,
      y: anchor.y + (world.rng.next() * 2 - 1) * GROUP_SPREAD,
    }
    const { x, y } = isSpawnPoint(near, view) ? near : anchor
    const enemy = spawnEnemy(world, kind, x, y)
    if (enemy && !paysCoins(world)) enemy.coins = enemy.exp = 0
    world.spawnBudget -= 1
  }
}

function paysCoins({ wave, time }: World): boolean {
  return !waveDef(wave).boss || time <= BOSS_RULES.coinWindow
}

function pickKind({ wave, rng }: World): EnemyKind {
  const mix = spawnMix(wave)
  let roll = rng.next() * mix.reduce((total, entry) => total + entry.weight, 0)
  return mix.find((entry) => (roll -= entry.weight) < 0)!.kind
}

function pointOutside(view: Rect, rng: Rng): Point {
  for (;;) {
    const point = { x: rng.next() * ARENA.w, y: rng.next() * ARENA.h }
    if (isSpawnPoint(point, view)) return point
  }
}

function isSpawnPoint({ x, y }: Point, view: Rect): boolean {
  const inArena = x >= 0 && x <= ARENA.w && y >= 0 && y <= ARENA.h
  const inView = x >= view.x && x <= view.x + view.w && y >= view.y && y <= view.y + view.h
  return inArena && !inView
}

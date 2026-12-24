import { ENEMIES, type EnemyKind } from '../data/enemies'
import { spawnMix, waveDef } from '../data/waves'
import type { Rng } from '../rules/rng'
import { ARENA, STEP, viewRect, type Point, type Rect } from './arena'
import { MAX_ENEMIES, spawnEnemy } from './enemies'
import type { World } from './world'

export const OPENING_SPAWN_BUDGET = 8
const GROUP_SPREAD = 30

export function spawnEnemies(world: World): void {
  const budget = world.spawnBudget + waveDef(world.wave).spawnRate * STEP
  world.spawnBudget = Math.min(budget, OPENING_SPAWN_BUDGET)
  while (world.spawnBudget >= 1 && world.enemies.length < MAX_ENEMIES) spawnGroup(world)
}

function spawnGroup(world: World): void {
  const kind = pickKind(world)
  const view = viewRect(world.hero)
  const anchor = pointOutside(view, world.rng)
  const size = Math.min(ENEMIES[kind].groupSize, MAX_ENEMIES - world.enemies.length)
  for (let member = 0; member < size; member++) {
    const near = {
      x: anchor.x + (world.rng.next() * 2 - 1) * GROUP_SPREAD,
      y: anchor.y + (world.rng.next() * 2 - 1) * GROUP_SPREAD,
    }
    const { x, y } = isSpawnPoint(near, view) ? near : anchor
    spawnEnemy(world, kind, x, y)
  }
  world.spawnBudget -= size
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

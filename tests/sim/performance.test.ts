import { expect, test } from 'vitest'
import { ENEMIES, type EnemyKind } from '../../src/data/enemies'
import { spawnEnemy } from '../../src/sim/enemies'
import { stepWorld, type Input, type World } from '../../src/sim/world'
import { armedWorld } from './arena'

const CROWD = 300
const STEPS = 600
const BUDGET_MS = 4
const LATE_WAVE = 19
const KINDS = Object.keys(ENEMIES) as EnemyKind[]
const SKILLS = ['lienLoi', 'thienKiep', 'kiemVu', 'vanDinh', 'ongDan', 'saBao']

function refill(world: World): void {
  while (world.enemies.length < CROWD) {
    const index = world.lastEnemyId
    const angle = index * 2.399
    const distance = 60 + ((index * 37) % 260)
    spawnEnemy(world, KINDS[index % KINDS.length], world.hero.x + Math.cos(angle) * distance, world.hero.y + Math.sin(angle) * distance)
  }
}

function circling(step: number): Input {
  const legs: Pick<Input, 'x' | 'y'>[] = [{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 0, y: -1 }]
  return { ...legs[Math.floor(step / 90) % legs.length], dash: false, aim: null, buffs: [false, false] }
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

test(`một bước với ${CROWD} quái và sáu chiêu cấp 10 có trung vị dưới ${BUDGET_MS} ms`, () => {
  const world = armedWorld({ character: 'truongCo', skills: SKILLS.map((id) => [id, 10]) })
  world.wave = LATE_WAVE
  world.hero.maxHp = world.hero.hp = 1e9
  const casts = new Map<string, number>()
  const durations: number[] = []
  let kills = 0

  for (let step = 0; step < STEPS; step++) {
    refill(world)
    expect(world.enemies).toHaveLength(CROWD)
    const input = circling(step)
    const before = performance.now()
    stepWorld(world, input)
    durations.push(performance.now() - before)
    for (const event of world.events) {
      if (event.type === 'cast') casts.set(event.skillId, (casts.get(event.skillId) ?? 0) + 1)
      if (event.type === 'enemyDeath') kills++
    }
  }

  const medianMs = median(durations)
  expect(medianMs, `stepWorld trung vị ${medianMs.toFixed(3)} ms/step, ${kills} kills`).toBeLessThan(BUDGET_MS)
  expect(world.status).toBe('fighting')
  expect([...casts.keys()].sort()).toEqual([...SKILLS].sort())
  expect(kills).toBeGreaterThan(CROWD)
})

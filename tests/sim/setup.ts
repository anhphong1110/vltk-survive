import { CHARACTERS } from '../../src/data/characters'
import { computeBuild, type OwnedSkill } from '../../src/rules/build'
import { createWorld, stepWorld, STEP, type Input, type World } from '../../src/sim/world'

export const IDLE: Input = { x: 0, y: 0, dash: false, aim: null, buffs: [false, false] }

export function newWorld(wave = 1, seed = 1): World {
  const character = CHARACTERS[0]
  const skills: OwnedSkill[] = [{ skillId: character.starter, level: 1 }]
  const build = computeBuild(character, 'chinhTong', skills, [])
  return createWorld({ character, build, skills, wave, seed })
}

export function quietWorld(wave = 1): World {
  const world = newWorld(wave)
  world.spawnBudget = Number.NEGATIVE_INFINITY
  world.cooldowns.fill(Number.POSITIVE_INFINITY)
  return world
}

export function run(world: World, seconds: number, input: Input = IDLE): void {
  for (let step = 0; step < Math.round(seconds / STEP); step++) stepWorld(world, input)
}

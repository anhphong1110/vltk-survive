import type { Scene } from 'phaser'
import type { SectId } from '../data/types'
import { viewRect, type World } from '../sim/world'
import { drawCoins, drawEnemies, drawHero } from './actors'
import { createDamageNumbers } from './damageNumbers'
import { createEffects } from './effects'
import { drawFloor } from './floor'
import { createHud } from './hud'
import { createPainter } from './painter'
import { bakeShapes } from './shapes'
import { drawEnemyAttacks, drawSkills } from './skills'
import { drawTelegraphs } from './telegraphs'

export interface BattleView {
  step(world: World): void
  draw(world: World, message: string | null): void
  reset(): void
}

const DEPTH = {
  floor: 0,
  corpses: 1,
  enemies: 2,
  hero: 3,
  skills: 4,
  numbers: 5,
  enemyAttacks: 6,
  telegraphs: 7,
  hud: 8,
} as const

export function createBattleView(scene: Scene, sect: SectId): BattleView {
  bakeShapes(scene)
  drawFloor(scene, DEPTH.floor)
  const corpses = createPainter(scene, DEPTH.corpses)
  const enemies = createPainter(scene, DEPTH.enemies)
  const hero = createPainter(scene, DEPTH.hero)
  const skills = createPainter(scene, DEPTH.skills, { glow: true })
  const enemyAttacks = createPainter(scene, DEPTH.enemyAttacks)
  const telegraphs = createPainter(scene, DEPTH.telegraphs)
  const layers = [corpses, enemies, hero, skills, enemyAttacks, telegraphs]
  const effects = createEffects()
  const numbers = createDamageNumbers(scene, DEPTH.numbers)
  const hud = createHud(scene, DEPTH.hud)

  return {
    step(world) {
      effects.tick()
      numbers.tick()
      for (const event of world.events) {
        effects.add(event)
        numbers.add(event)
      }
    },
    draw(world, message) {
      const { x, y } = viewRect(world.hero)
      scene.cameras.main.setScroll(x, y)
      for (const layer of layers) layer.begin()
      effects.drawCorpses(corpses)
      drawCoins(corpses, world.coins)
      drawEnemies(enemies, world.enemies)
      drawHero(hero, world, sect)
      drawSkills(skills, world)
      effects.draw(skills)
      drawEnemyAttacks(enemyAttacks, world)
      drawTelegraphs(telegraphs, world.telegraphs)
      for (const layer of layers) layer.end()
      hud.draw(world, message)
    },
    reset() {
      effects.clear()
      numbers.clear()
    },
  }
}

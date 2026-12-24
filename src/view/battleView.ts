import type { Scene } from 'phaser'
import type { CharacterDef } from '../data/types'
import { viewRect, waveDef, type World } from '../sim/world'
import { drawCoins, drawEnemies, drawHero, drawShadows } from './actors'
import { createDamageNumbers } from './damageNumbers'
import { createEffects } from './effects'
import { createHud } from './hud'
import { createPainter } from './painter'
import { createScenery } from './scenery'
import { shakeFor } from './shake'
import { bakeShapes } from './shapes'
import { drawEnemyAttacks, drawSkills } from './skills'
import { bakeActors, hasEnemyArt } from './sprites'
import { drawTelegraphs } from './telegraphs'

export interface BattleView {
  step(world: World): void
  draw(world: World, message: string | null): void
  reset(): void
}

export interface BattleViewOptions {
  reduceFlash: boolean
  screenShake: boolean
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

export function createBattleView(
  scene: Scene,
  character: CharacterDef,
  { reduceFlash = false, screenShake = true }: Partial<BattleViewOptions> = {},
): BattleView {
  bakeShapes(scene)
  bakeActors(scene, character.id)
  const scenery = createScenery(scene, DEPTH.floor)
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
  let previous = { x: 0, y: 0 }
  let moving = false

  return {
    step(world) {
      const { x, y } = world.hero
      moving = x !== previous.x || y !== previous.y
      previous = { x, y }
      effects.tick()
      numbers.tick()
      for (const event of world.events) {
        effects.add(event)
        numbers.add(event)
        if (screenShake) shakeFor(scene, event)
      }
    },
    draw(world, message) {
      const view = viewRect(world.hero)
      scene.cameras.main.setScroll(view.x, view.y)
      scenery.show(waveDef(world.wave).scene)
      for (const layer of layers) layer.begin()
      effects.drawCorpses(corpses, reduceFlash)
      drawCoins(corpses, world.coins)
      drawShadows(corpses, world.enemies.filter((enemy) => hasEnemyArt(enemy.kind)))
      drawEnemies(enemies, world)
      drawHero(hero, world, character, moving)
      drawSkills(skills, world)
      effects.draw(skills, view, reduceFlash)
      drawEnemyAttacks(enemyAttacks, world)
      drawTelegraphs(telegraphs, world.telegraphs)
      for (const layer of layers) layer.end()
      hud.draw(world, message)
    },
    reset() {
      previous = { x: 0, y: 0 }
      moving = false
      effects.clear()
      numbers.clear()
      scene.cameras.main.resetFX()
    },
  }
}

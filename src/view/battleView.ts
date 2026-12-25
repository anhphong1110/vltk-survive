import type { Scene } from 'phaser'
import { drawBuffAuras } from '../art/effects/buffAura'
import { densityOf, dimmed, easedDensity } from '../art/effects/density'
import type { CharacterDef } from '../data/types'
import type { Worn } from '../rules/gear'
import type { Settings } from '../rules/milestones'
import { viewRect, waveDef, type World } from '../sim/world'
import { drawAllies, drawCoins, drawEnemies, drawHero, drawShadows } from './actors'
import { drawBirths } from './births'
import { createDamageNumbers } from './damageNumbers'
import { createEffects } from './effects'
import { createHud, type Purse } from './hud'
import { createPainter } from './painter'
import { createScenery } from './scenery'
import { shakeFor } from './shake'
import { bakeShapes } from './shapes'
import { drawEnemyAttacks, drawSkills } from './skills'
import { bakeBosses, bakeEnemies, bakeHero, FRONT_TURN, heroFigure, heroTurn } from './sprites'
import { drawTelegraphs } from './telegraphs'

export interface BattleView {
  step(world: World): void
  draw(world: World, message: string | null, lean: boolean): void
  dress(worn: Worn): void
}

type Comfort = Pick<Settings, 'reduceFlash' | 'screenShake'>

export interface BattleViewOptions {
  comfort: () => Comfort
  purse: Purse
  worn: Worn
}

const DEPTH = {
  floor: 0,
  corpses: 1,
  enemies: 2,
  auras: 2.5,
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
  { comfort = () => ({ reduceFlash: false, screenShake: true }), purse = { gold: 0, exp: 0 }, worn = {} }: Partial<BattleViewOptions> = {},
): BattleView {
  bakeShapes(scene)
  bakeHero(scene, character, worn)
  bakeEnemies(scene)
  const scenery = createScenery(scene, DEPTH.floor)
  const corpses = createPainter(scene, DEPTH.corpses)
  const enemies = createPainter(scene, DEPTH.enemies)
  const auras = createPainter(scene, DEPTH.auras, { glow: true })
  const hero = createPainter(scene, DEPTH.hero)
  const skills = createPainter(scene, DEPTH.skills, { glow: true })
  const enemyAttacks = createPainter(scene, DEPTH.enemyAttacks)
  const telegraphs = createPainter(scene, DEPTH.telegraphs)
  const layers = [corpses, enemies, auras, hero, skills, enemyAttacks, telegraphs]
  const effects = createEffects(heroFigure(character.id))
  const numbers = createDamageNumbers(scene, DEPTH.numbers, heroFigure(character.id))
  const hud = createHud(scene, DEPTH.hud, purse)
  let previous = { x: 0, y: 0 }
  let moving = false
  let castAt = -Infinity
  let turn = FRONT_TURN
  const densityAt = easedDensity()

  return {
    step(world) {
      const { x, y } = world.hero
      moving = x !== previous.x || y !== previous.y
      previous = { x, y }
      effects.tick()
      numbers.tick()
      const { screenShake } = comfort()
      for (const event of world.events) {
        if (event.type === 'cast') castAt = world.time
        effects.add(event, world.hero)
        numbers.add(event)
        if (screenShake) shakeFor(scene, event)
      }
    },
    draw(world, message, lean) {
      const view = viewRect(world.hero)
      scene.cameras.main.setScroll(view.x, view.y)
      scenery.show(waveDef(world.wave).scene)
      for (const layer of layers) layer.begin()
      const { reduceFlash } = comfort()
      effects.drawCorpses(corpses, reduceFlash, lean)
      drawCoins(corpses, world.coins)
      drawShadows(corpses, world.enemies)
      bakeBosses(scene, world.enemies)
      drawEnemies(enemies, world)
      drawAllies(hero, world)
      turn = heroTurn(world.hero.aim.dir, turn)
      const feet = { x: world.hero.x, y: world.hero.y + world.hero.radius - 1 }
      const buffs = world.buffs.flatMap((slot) => (slot && slot.remaining > 0 ? [slot.id] : []))
      const density = densityAt(densityOf(world.enemies.length, lean), world.time)
      drawBuffAuras(dimmed(auras, density.alpha), feet, world.hero.radius, buffs, world.time, reduceFlash, density.particles)
      drawHero(hero, world, character, { moving, castAt, turn })
      const faded = dimmed(skills, density.alpha)
      drawSkills(faded, world, reduceFlash)
      effects.draw(faded, view, reduceFlash, lean, density.particles)
      effects.drawHostile(enemyAttacks, reduceFlash)
      drawEnemyAttacks(enemyAttacks, world)
      drawTelegraphs(telegraphs, world.telegraphs)
      drawBirths(telegraphs, world.births)
      for (const layer of layers) layer.end()
      hud.draw(world, message)
    },
    dress(next) {
      bakeHero(scene, character, next)
    },
  }
}

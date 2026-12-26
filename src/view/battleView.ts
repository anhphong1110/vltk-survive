import type { Scene } from 'phaser'
import { drawBuffAuras } from '../art/effects/buffAura'
import { densityOf, dimmed, easedDensity } from '../art/effects/density'
import { staffTip } from '../art/figures/hero'
import type { CharacterDef } from '../data/types'
import type { Worn } from '../rules/gear'
import type { Settings } from '../rules/milestones'
import { viewRect, type World } from '../sim/world'
import { drawAllies, drawCoins, drawEnemies, drawHero, drawShadows } from './actors'
import { drawBirths } from './births'
import { dimmedLayers } from './clips'
import { drawConLonStates } from './conLonStates'
import { createDamageNumbers } from './damageNumbers'
import { createEffects } from './effects'
import { createHeroPose } from './heroPose'
import { createHud, type Purse } from './hud'
import { createPainter } from './painter'
import { createScenery } from './scenery'
import { shakeFor } from './shake'
import { bakeShapes } from './shapes'
import { drawEnemyAttacks, drawSkills } from './skills'
import { createSpellArt } from './spellArt'
import { heroFigure, heroTier } from './sprites'
import { drawTelegraphs } from './telegraphs'
import { createTwins } from './twins'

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
  groundSpells: 1.5,
  groundGlow: 1.6,
  enemies: 2,
  auras: 2.5,
  hero: 3,
  airSpells: 3.5,
  airGlow: 3.6,
  skills: 4,
  numbers: 5,
  enemyAttacks: 6,
  telegraphs: 7,
  hud: 8,
} as const

const REPEAT_DELAY = 0.15

function repeatDelays({ events, relics }: World): number[] {
  const cast = new Set<string>()
  return events.map((event) => {
    if (event.type !== 'cast' || !relics.includes('songDaoKhuyet')) return 0
    const repeat = cast.has(event.skillId)
    cast.add(event.skillId)
    return repeat ? REPEAT_DELAY : 0
  })
}

export function createBattleView(
  scene: Scene,
  character: CharacterDef,
  { comfort = () => ({ reduceFlash: false, screenShake: true }), purse = { gold: 0, exp: 0 }, worn = {} }: Partial<BattleViewOptions> = {},
): BattleView {
  bakeShapes(scene)
  const figure = heroFigure(character.id)
  const scenery = createScenery(scene, DEPTH.floor)
  const corpses = createPainter(scene, DEPTH.corpses)
  const groundSpells = createPainter(scene, DEPTH.groundSpells)
  const groundGlow = createPainter(scene, DEPTH.groundGlow, { glow: true })
  const enemies = createPainter(scene, DEPTH.enemies)
  const auras = createPainter(scene, DEPTH.auras, { glow: true })
  const hero = createPainter(scene, DEPTH.hero)
  const airSpells = createPainter(scene, DEPTH.airSpells)
  const airGlow = createPainter(scene, DEPTH.airGlow, { glow: true })
  const skills = createPainter(scene, DEPTH.skills, { glow: true })
  const enemyAttacks = createPainter(scene, DEPTH.enemyAttacks)
  const telegraphs = createPainter(scene, DEPTH.telegraphs)
  const layers = [corpses, groundSpells, groundGlow, enemies, auras, hero, airSpells, airGlow, skills, enemyAttacks, telegraphs]
  const effects = createEffects(figure)
  const spells = createSpellArt(figure)
  const numbers = createDamageNumbers(scene, DEPTH.numbers, figure)
  const hud = createHud(scene, DEPTH.hud, purse)
  const heroPose = createHeroPose()
  const twins = createTwins()
  let tier = heroTier(worn)
  const densityAt = easedDensity()

  return {
    step(world) {
      heroPose.step(world)
      effects.tick()
      spells.tick()
      numbers.tick()
      const tip = staffTip(heroPose.pose(world, tier), world.hero)
      const delays = repeatDelays(world)
      const { screenShake } = comfort()
      world.events.forEach((event, index) => {
        const delay = delays[index]
        const twin = event.type === 'enemyDeath' && event.kind === 'songSu' ? twins.fallen(world.enemies, event) : 0
        effects.add(event, world.hero, { tip, twin, delay })
        spells.add(event, world.hero, tip, delay)
        numbers.add(event)
        if (screenShake) shakeFor(scene, event)
      })
      twins.note(world.enemies)
    },
    draw(world, message, lean) {
      const view = viewRect(world.hero)
      scene.cameras.main.setScroll(view.x, view.y)
      scenery.show(world.wave, world.training !== null, world.time, lean)
      for (const layer of layers) layer.begin()
      const { reduceFlash } = comfort()
      effects.drawCorpses(corpses, reduceFlash, lean)
      drawCoins(corpses, world.coins)
      drawShadows(corpses, world.enemies)
      drawEnemies(enemies, world)
      drawAllies(hero, world)
      const feet = { x: world.hero.x, y: world.hero.y + world.hero.radius - 1 }
      const buffs = world.buffs.flatMap((slot) => (slot && slot.remaining > 0 ? [slot.id] : []))
      const density = densityAt(densityOf(world.enemies.length, lean), world.time)
      drawBuffAuras(dimmed(auras, density.alpha), feet, world.hero.radius, buffs, world.time, reduceFlash, density.particles)
      drawHero(hero, world, character, heroPose.pose(world, tier))
      const spellLayers = dimmedLayers({ ground: groundSpells, air: airSpells, groundGlow, airGlow }, density.alpha)
      drawConLonStates(spellLayers, world, figure, reduceFlash, lean)
      spells.draw(spellLayers, world.hero, reduceFlash, lean)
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
      tier = heroTier(next)
    },
  }
}

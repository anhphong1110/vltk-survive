import { describe, expect, test } from 'vitest'
import { effectsOf } from '../../src/battle/effects/combatEffects.ts'
import { createEffectPlayer } from '../../src/battle/effects/effectPlayer.ts'
import { burnClips } from '../../src/battle/effects/gearEffects.ts'
import { ENTITY_FLAGS, type WorldSnapshot } from '../../src/contracts/snapshot.ts'
import { createGearArena, METAL, seconds, VOLLEY } from '../unit/legendary.harness.ts'
import { contextOf, drawAt, EVENT_AT, legendary } from './gearStage.ts'
import { recordLayers } from './recorder.ts'

describe('the flames of a fire weapon', () => {
  const WIELDER = contextOf({}, 'hoa').build
  const LIT = { alpha: 1, slots: 140, calm: false }

  const burningFoe = () => {
    const world = contextOf({}, 'hoa').world as WorldSnapshot
    world.enemies.count = 1
    world.enemies.x[0] = EVENT_AT.x
    world.enemies.flags[0] = ENTITY_FLAGS.burning
    return world
  }

  test.each([
    ['another weapon element', { legendaryEffectIds: ['amDuongBoi'], weaponElement: 'kim' }],
    ['no Âm Dương Bội', { legendaryEffectIds: [], weaponElement: 'hoa' }],
  ] as const)('stays dark with %s', (_name, gear) => {
    expect(burnClips(burningFoe(), { ...WIELDER, gear }, LIT)).toEqual([])
  })

  test('stays dark when calm', () => {
    expect(burnClips(burningFoe(), WIELDER, { ...LIT, calm: true })).toEqual([])
  })

  test('follows the foe the core sets alight', () => {
    const arena = createGearArena({ legendaries: ['amDuongBoi'], weapon: 'hoa', actives: ['lienLoi'] })
    const world = arena.sim.snapshot
    arena.spawn(world.hero.x + 100, world.hero.z, METAL)
    arena.spawn(world.hero.x + 150, world.hero.z)
    const frames: { alight: number; drawn: number }[] = []
    for (let tick = 0; tick < seconds(8); tick++) {
      arena.run(1)
      const flags = [...world.enemies.flags.subarray(0, world.enemies.count)]
      frames.push({
        alight: flags.filter((flag) => flag & ENTITY_FLAGS.burning).length,
        drawn: burnClips(world, WIELDER, LIT).length,
      })
    }

    expect(frames.some(({ alight }) => alight > 0)).toBe(true)
    expect(frames.some(({ alight }) => alight === 0)).toBe(true)
    expect(frames.map(({ drawn }) => drawn)).toEqual(frames.map(({ alight }) => alight))
  })
})

describe('the blood shield shell', () => {
  const shielded = () => {
    const context = contextOf()
    const world = context.world as WorldSnapshot
    world.hero.shield = 40
    const player = createEffectPlayer()
    const trigger = (nowMs: number) => player.add(effectsOf(legendary('huyetTamY'), context), nowMs)
    trigger(0)
    return { context, world, player, trigger }
  }

  test('stays on the hero while the shield holds and leaves with it', () => {
    const { context, world, player } = shielded()

    expect(drawAt(player, context, 3000)).not.toEqual([])
    world.hero.shield = 0
    expect(drawAt(player, context, 3010)).toEqual([])
    expect(player.size).toBe(0)
  })

  test('never stays on a fallen hero', () => {
    const { context, world, player } = shielded()
    world.hero.hp = 0

    expect(drawAt(player, context, 10)).toEqual([])
    expect(player.size).toBe(0)
  })

  test('ends on a switch to low graphics, but not when frames are merely shed', () => {
    const shed = shielded()
    const record = recordLayers()
    shed.player.draw(record.layers, {
      nowMs: 1000,
      alpha: 1,
      world: shed.world,
      warnings: [],
      lean: true,
      lowGraphics: false,
      reducedMotion: false,
      reduceFlash: false,
    })
    expect(shed.player.size).toBe(1)

    const { context, player } = shielded()
    expect(drawAt(player, context, 1000, true)).toEqual([])
    expect(player.size).toBe(0)
  })

  test('never stacks when the shield is announced again', () => {
    const { player, trigger } = shielded()
    trigger(4000)

    expect(player.size).toBe(1)
  })

  test('is drawn for as long as the core holds the shield, announced only once', () => {
    const arena = createGearArena({ legendaries: ['huyetTamY'], actives: [VOLLEY], lifeSteal: 20 })
    const world = arena.sim.snapshot
    const foe = arena.spawn(world.hero.x + 80, world.hero.z)
    const context = { ...contextOf(), world }
    const player = createEffectPlayer()
    const frames: { up: boolean; drawn: boolean }[] = []
    let announced = 0
    for (let tick = 0; tick < seconds(30); tick++) {
      if (tick === seconds(20)) arena.rt.enemies.buffer.x[foe.slot] = 2000
      const nowMs = (tick * 1000) / 60
      for (const { event } of arena.run(1)) {
        if (event.type !== 'legendaryTriggered') continue
        announced++
        player.add(effectsOf(event, context), nowMs)
      }
      frames.push({ up: world.hero.shield > 0, drawn: drawAt(player, context, nowMs).length > 0 })
    }

    expect(announced).toBe(1)
    expect(frames.filter(({ up }) => up).length).toBeGreaterThan(seconds(18))
    expect(frames.at(-1)!.up).toBe(false)
    expect(frames.map(({ drawn }) => drawn)).toEqual(frames.map(({ up }) => up))
  })

  test('is not pushed out by a crowd of other effects', () => {
    const { context, player } = shielded()
    for (let count = 0; count < 200; count++) player.add(effectsOf(legendary('muLongHac'), context), 10)

    expect(player.size).toBeLessThanOrEqual(140)
    expect(drawAt(player, context, 1000)).not.toEqual([])
  })
})

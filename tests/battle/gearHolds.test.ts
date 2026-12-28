import { describe, expect, test } from 'vitest'
import { effectsOf } from '../../src/battle/effects/combatEffects.ts'
import { asEffects } from '../../src/battle/effects/effectTypes.ts'
import { createEffectPlayer } from '../../src/battle/effects/effectPlayer.ts'
import { burnClips } from '../../src/battle/effects/gearEffects.ts'
import { ENTITY_FLAGS, type WorldSnapshot } from '../../src/contracts/snapshot.ts'
import { createGearArena, METAL, seconds, VOLLEY } from '../unit/legendary.harness.ts'
import { contextOf, drawAt, EVENT_AT, legendary } from './gearStage.ts'
import { recordLayers } from './recorder.ts'

describe('the flames of a fire weapon', () => {
  const WIELDER = contextOf({}, 'hoa').build

  const flames = () => {
    const context = contextOf({}, 'hoa')
    const world = context.world as WorldSnapshot
    const { enemies } = world
    const burning = new Set<number>()
    const player = createEffectPlayer()
    const stand = (uid: number, x: number, alight: boolean) => {
      enemies.count = 1
      enemies.uid[0] = uid
      enemies.x[0] = enemies.previousX[0] = x
      enemies.z[0] = enemies.previousZ[0] = EVENT_AT.z
      enemies.flags[0] = alight ? ENTITY_FLAGS.burning : 0
    }
    const scan = (nowMs: number) => {
      player.add(asEffects(burnClips(world, WIELDER, burning, false)), nowMs)
      return drawAt(player, context, nowMs).flatMap((item) => (item.kind === 'sprite' ? [item] : []))
    }
    return { world, player, stand, scan }
  }

  test('rides a burning foe for as long as it burns', () => {
    const { player, stand, scan } = flames()
    stand(7, 300, true)
    const [lit] = scan(0)
    stand(7, 340, true)
    const [carried] = scan(1000)

    expect(player.size).toBe(1)
    expect(lit!.x).toBeCloseTo(300)
    expect(carried!.x).toBeCloseTo(340)

    stand(7, 340, false)
    expect(scan(1010)).toEqual([])
    expect(player.size).toBe(0)
  })

  test('goes out with a foe that leaves the field', () => {
    const { world, player, stand, scan } = flames()
    stand(7, 300, true)
    scan(0)
    world.enemies.count = 0

    expect(scan(10)).toEqual([])
    expect(player.size).toBe(0)
  })

  test('lights again when the same foe burns again', () => {
    const { stand, scan } = flames()
    stand(7, 300, true)
    scan(0)
    stand(7, 300, false)
    scan(10)
    stand(7, 300, true)

    expect(scan(20)).not.toEqual([])
  })

  test.each([
    ['another weapon element', { legendaryEffectIds: ['amDuongBoi'], weaponElement: 'kim' }],
    ['no Âm Dương Bội', { legendaryEffectIds: [], weaponElement: 'hoa' }],
  ] as const)('stays dark with %s', (_name, gear) => {
    const { world, stand } = flames()
    stand(7, 300, true)

    expect(burnClips(world, { ...WIELDER, gear }, new Set(), false)).toEqual([])
  })

  test('stays dark when calm', () => {
    const { world, stand } = flames()
    stand(7, 300, true)

    expect(burnClips(world, WIELDER, new Set(), true)).toEqual([])
  })

  test('follows the foe the core sets alight', () => {
    const arena = createGearArena({ legendaries: ['amDuongBoi'], weapon: 'hoa', actives: ['lienLoi'] })
    const world = arena.sim.snapshot
    arena.spawn(world.hero.x + 100, world.hero.z, METAL)
    arena.spawn(world.hero.x + 150, world.hero.z)
    const context = { ...contextOf({}, 'hoa'), world }
    const burning = new Set<number>()
    const player = createEffectPlayer()
    const frames: { alight: boolean; drawn: boolean }[] = []
    for (let tick = 0; tick < seconds(8); tick++) {
      arena.run(1)
      const nowMs = (tick * 1000) / 60
      player.add(asEffects(burnClips(world, WIELDER, burning, false)), nowMs)
      const flags = [...world.enemies.flags.subarray(0, world.enemies.count)]
      frames.push({
        alight: flags.some((flag) => flag & ENTITY_FLAGS.burning),
        drawn: drawAt(player, context, nowMs).length > 0,
      })
    }

    expect(frames.some(({ alight }) => alight)).toBe(true)
    expect(frames.some(({ alight }) => !alight)).toBe(true)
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

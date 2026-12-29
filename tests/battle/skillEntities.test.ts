import { afterEach, describe, expect, test } from 'vitest'
import { BOOKS } from '../../src/art/effects/flipbook.ts'
import { drawFields } from '../../src/battle/draw/fields.ts'
import { slotOfEnemy } from '../../src/battle/draw/enemySlots.ts'
import { drawProjectiles } from '../../src/battle/draw/projectiles.ts'
import { fieldKey } from '../../src/battle/effects/skillEntities.ts'
import { BLADE_LOOKS, FIELD_LOOKS } from '../../src/battle/effects/skillLooks.ts'
import { LAYER_ORDER } from '../../src/battle/layers.ts'
import { MAX_ACTIVE_FIELDS } from '../../src/contracts/constants.ts'
import { ARENA_BOUNDS, ENTITY_FLAGS, type WorldSnapshot } from '../../src/contracts/index.ts'
import { toStage } from '../../src/shell/groundProjection.ts'
import { DUMMY, seconds } from '../unit/legendary.harness.ts'
import {
  activeStage,
  foeHip,
  FOES,
  learned,
  radiusDrawn,
  sheetKey,
  stage,
  type Frame,
} from './huyenLoiStage.ts'
import { bareBuild } from './bareBuild.ts'
import { firstPerSpot, radiusOf as radiusAt, STAGES } from './lietHoaStage.ts'
import { recordLayers } from './recorder.ts'

const playedBy = (frames: readonly Frame[], key: string) =>
  frames.flatMap(({ clips }) => clips.filter(({ book }) => book.key === key))

const drawnWith = (frame: Pick<Frame, 'sprites'>, key: string) =>
  firstPerSpot(frame.sprites.filter((sprite) => sprite.key === key))

const fieldIsUp = (scene: ReturnType<typeof activeStage>) => () => scene.arena.sim.snapshot.fields.count > 0
const fieldIsGone = (scene: ReturnType<typeof activeStage>) => () => scene.arena.sim.snapshot.fields.count === 0

describe('fields drawn from the snapshot', () => {
  test('keeps the path a field was cast on until the field ends', () => {
    const scene = activeStage('tranPhu', 'tranPhu-b')
    scene.runUntil(fieldIsUp(scene))
    scene.context.build = bareBuild({ activeSkills: [learned('tranPhu', 'tranPhu-a')] })

    const frames = scene.runUntil(fieldIsGone(scene))

    expect(playedBy(frames, BOOKS.gust.key)).toEqual([])
    expect(drawnWith(frames[0]!, BOOKS.gust.key)).toEqual([])
    const [burst] = playedBy(frames, BOOKS.burst.key)
    expect(burst!.width).toBeCloseTo(58 * 2.4)
  })

  test('draws the array over the rule radius and drops it with the field', () => {
    const scene = activeStage('tranPhu', null)
    const [cast] = scene.runUntil(fieldIsUp(scene)).slice(-1)
    const radius = scene.arena.sim.snapshot.fields.radius[0]!

    const [array] = drawnWith(cast!, BOOKS.array.key)
    expect(array!.options.width).toBeCloseTo((BOOKS.array.width * radius) / 182)

    const after = scene.runUntil(fieldIsGone(scene)).at(-1)!
    expect(drawnWith(after, BOOKS.array.key)).toEqual([])
    expect(playedBy([after], BOOKS.burst.key)).toEqual([])
  })

  test.each([
    ['thienLoiVong-b', 'thienLoiVong-a'],
    ['thienLoiVong-a', 'thienLoiVong-b'],
  ] as const)('keeps the %s look on a live net after a recast as %s', (born, recast) => {
    const scene = activeStage('thienLoiVong', born, [{ dx: 60, dz: 0, boss: true }, { dx: -290, dz: 0, boss: true }])
    const { fields, hero } = scene.arena.sim.snapshot
    Object.assign(scene.arena.rt.stats, { attackSpeedMultiplier: 2 })
    const birth = scene.runUntil(fieldIsUp(scene))
    const [oldUid, oldX, oldZ] = [fields.uid[0]!, fields.x[0]!, fields.z[0]!]
    scene.context.build = bareBuild({ activeSkills: [learned('thienLoiVong', recast)] })
    scene.arena.rt.skillBar.active[0]!.variantId = recast
    hero.x = hero.previousX = hero.x - 250

    let overlapped = 0
    const frames = [...birth, ...scene.runUntil(() => {
      if (fields.count === 2) overlapped++
      return !fields.uid.subarray(0, fields.count).includes(oldUid)
    })]

    const feet = toStage(oldX, oldZ)
    const struck = frames.map(({ events }) =>
      events.some((event) => event.type === 'enemyDamaged' && event.enemyUid === scene.enemies[0]!.uid),
    )
    const marked = frames.map((frame) =>
      playedBy([frame], BOOKS.burst.key).some(({ at, width }) => width === 47 && at.x === feet.x),
    )
    const gusted = frames.map((frame) => playedBy([frame], BOOKS.gust.key).some(({ at }) => at.x === feet.x))

    expect(overlapped).toBeGreaterThan(30)
    expect(marked).toEqual(struck.map((hit) => hit && born === 'thienLoiVong-b'))
    expect(gusted).toEqual(struck.map((hit) => hit && born === 'thienLoiVong-a'))
  })

  test('spreads the thunder net over the rule radius', () => {
    const scene = activeStage('thienLoiVong', 'thienLoiVong-a')
    const [cast] = scene.runUntil(fieldIsUp(scene)).slice(-1)

    const [net] = drawnWith(cast!, sheetKey('thunder/thienLoiVong'))

    expect(radiusDrawn('thunder/thienLoiVong', net!)).toBeCloseTo(scene.arena.sim.snapshot.fields.radius[0]!)
  })

  test.each(['tranPhu', 'thienLoiVong'] as const)('leaves %s out of the generic field drawing', (skillId) => {
    const scene = activeStage(skillId, null)
    scene.runUntil(fieldIsUp(scene))
    const { fields } = scene.arena.sim.snapshot
    const { drawn } = scene.draw()
    const record = recordLayers()

    drawFields(record.layers, scene.arena.sim.snapshot, drawn)

    expect(drawn.has(fieldKey(fields.uid[0]!))).toBe(true)
    expect(record.drawn('playerFields')).toEqual([])
  })

  test.each(['tranPhu', 'thienLoiVong'] as const)('keeps the %s boundary under reduced motion', (skillId) => {
    const scene = activeStage(skillId, null)
    scene.runUntil(fieldIsUp(scene))

    expect(scene.draw({ calm: true }).outlines).toBeGreaterThan(0)
  })
})

describe('the sword array', () => {
  const orbiting = () => {
    const scene = activeStage('loiKiemTran', null, [{ dx: 100, dz: 0 }])
    scene.runUntil(() => scene.arena.sim.snapshot.projectiles.count > 0)
    scene.run(5)
    return scene
  }

  test('draws one sword per snapshot blade, at the interpolated position, lifted off the ground', () => {
    const scene = orbiting()
    const { projectiles } = scene.arena.sim.snapshot
    const blades = Array.from({ length: projectiles.count }, (_, slot) =>
      toStage(
        (projectiles.previousX[slot]! + projectiles.x[slot]!) / 2,
        (projectiles.previousZ[slot]! + projectiles.z[slot]!) / 2,
      ),
    )

    const swords = drawnWith(scene.draw({ alpha: 0.5 }), sheetKey('thunder/loiKiemTran'))

    expect(swords).toHaveLength(projectiles.count)
    swords.forEach((sword, index) => {
      expect(sword.x).toBeCloseTo(blades[index]!.x)
      expect(sword.y).toBeCloseTo(blades[index]!.y - 28)
      expect(radiusDrawn('thunder/loiKiemTran', sword)).toBeCloseTo(projectiles.radius[index]!)
    })
  })

  test('is not drawn again by the generic projectiles', () => {
    const scene = orbiting()
    const { drawn } = scene.draw()
    const record = recordLayers()

    drawProjectiles(record.layers, scene.arena.sim.snapshot, 1, 0, drawn)

    expect(record.drawn('projectiles')).toEqual([])
  })

  test('dives into the nearest foe and bursts once when the b swords expire', () => {
    const scene = activeStage('loiKiemTran', 'loiKiemTran-b', [{ dx: 60, dz: 0 }])
    scene.runUntil(() => scene.arena.sim.snapshot.projectiles.count > 0)
    const frames = scene.runUntil(() => scene.arena.sim.snapshot.projectiles.count === 0)
    const last = frames.at(-1)!

    const swords = playedBy([last], sheetKey('thunder/loiKiemTran'))
    const bursts = playedBy([last], BOOKS.burst.key).filter(({ width }) => width > 100)

    expect(swords).toHaveLength(3)
    expect(swords.every(({ travel, life }) => travel !== undefined && life === 0.12)).toBe(true)
    expect(bursts.map(({ width }) => width)).toEqual([58 * 2.4])
  })

  test('dives on the real burst while the arena wall squeezes the blades', () => {
    const scene = activeStage('loiKiemTran', 'loiKiemTran-b', [])
    const { hero } = scene.arena.sim.snapshot
    hero.x = hero.previousX = ARENA_BOUNDS.minX + 20
    const near = scene.arena.spawn(hero.x + 100, hero.z)
    scene.arena.spawn(hero.x + 130, hero.z)
    scene.runUntil(() => scene.arena.sim.snapshot.projectiles.count > 0)
    const last = scene.runUntil(() => scene.arena.sim.snapshot.projectiles.count === 0).at(-1)!
    const { x, z } = scene.arena.rt.enemies.buffer
    const foe = toStage(x[near.slot]!, z[near.slot]!)

    expect(playedBy([last], sheetKey('thunder/loiKiemTran'))).toHaveLength(3)
    const bursts = playedBy([last], BOOKS.burst.key).filter(({ width }) => width > 100)
    expect(bursts.map(({ at }) => at)).toEqual([{ x: foe.x, y: foe.y - foeHip(DUMMY) }])
  })

  test('dives when the burst itself ends the wave', () => {
    const scene = activeStage('loiKiemTran', 'loiKiemTran-b', [{ dx: 90, dz: 0 }])
    scene.runUntil(() => scene.arena.sim.snapshot.projectiles.count > 0)
    scene.run(seconds(3.7))
    endWaveWithNextHit(scene)
    const last = scene.runUntil(() => scene.arena.sim.snapshot.projectiles.count === 0).at(-1)!

    expect(last.events.map(({ type }) => type)).toContain('waveCleared')
    expect(playedBy([last], sheetKey('thunder/loiKiemTran'))).toHaveLength(3)
  })

  test('does not mistake the blade hit that ends the wave for the burst', () => {
    const scene = activeStage('loiKiemTran', 'loiKiemTran-b', [{ dx: 90, dz: 0 }])
    scene.runUntil(() => scene.arena.sim.snapshot.projectiles.count > 0)
    scene.run(seconds(2.6))
    endWaveWithNextHit(scene)
    const frames = scene.runUntil(() => scene.arena.sim.snapshot.projectiles.count === 0)

    expect(frames.at(-1)!.events.map(({ type }) => type)).toContain('waveCleared')
    expect(frames.at(-1)!.events.map(({ type }) => type)).toContain('enemyDamaged')
    expect(playedBy(frames, sheetKey('thunder/loiKiemTran'))).toEqual([])
  })

  test('waits out the swords that Kiếm Luân Kinh keeps longer', () => {
    const manualled = () => {
      const scene = stage(
        bareBuild({ activeSkills: [learned('loiKiemTran', 'loiKiemTran-b')], manualIds: ['manual:kiemLuanKinh'] }),
        [{ dx: 90, dz: 0 }],
      )
      scene.runUntil(() => scene.arena.sim.snapshot.projectiles.count > 0)
      return scene
    }
    const cleared = manualled()
    cleared.run(seconds(4.1))
    endWaveWithNextHit(cleared)
    const full = manualled()

    const early = cleared.runUntil(() => cleared.arena.sim.snapshot.projectiles.count === 0)
    const late = full.runUntil(() => full.arena.sim.snapshot.projectiles.count === 0)

    expect(early.at(-1)!.events.map(({ type }) => type)).toContain('waveCleared')
    expect(playedBy(early, sheetKey('thunder/loiKiemTran'))).toEqual([])
    expect(playedBy(late, sheetKey('thunder/loiKiemTran'))).toHaveLength(4)
  })

  test('forgets the elites that have left the field', () => {
    const scene = activeStage('thienLoiVong', 'thienLoiVong-b', [{ dx: 60, dz: 0, boss: true }])
    scene.runUntil(fieldIsUp(scene))
    expect(scene.context.memory.elites.size).toBe(1)

    scene.arena.rt.enemies.hp[scene.enemies[0]!.slot] = 0
    scene.run(2)

    expect(scene.context.memory.elites.size).toBe(0)
  })
})

function endWaveWithNextHit({ arena, enemies }: ReturnType<typeof activeStage>) {
  const { hp } = arena.rt.enemies
  for (let slot = 0; slot < arena.sim.snapshot.enemies.count; slot++) hp[slot] = slot === enemies[0]!.slot ? 1 : 0
}

describe('the returning blade', () => {
  test('follows its snapshot position while the hero dashes away', () => {
    const scene = activeStage('phiDaoHoiToan', null, [{ dx: 200, dz: 0, boss: true }])
    const { hero, projectiles } = scene.arena.sim.snapshot
    const away = () => Math.hypot(projectiles.x[0]! - hero.x, projectiles.z[0]! - hero.z)
    scene.runUntil(() => projectiles.count > 0)
    let farthest = 0
    scene.runUntil(() => {
      const returning = away() < farthest
      farthest = Math.max(farthest, away())
      return returning
    })

    for (const dash of [-150, 90]) {
      hero.x = hero.previousX = hero.x + dash
      scene.run(2)
      const [blade] = drawnWith(scene.draw({ alpha: 0.5 }), sheetKey('fire/phiDaoHoiToan'))
      const spot = toStage(
        (projectiles.previousX[0]! + projectiles.x[0]!) / 2,
        (projectiles.previousZ[0]! + projectiles.z[0]!) / 2,
      )

      expect(projectiles.count).toBe(1)
      expect(blade!.x).toBeCloseTo(spot.x)
      expect(blade!.y).toBeCloseTo(spot.y - 42)
    }
  })
})

const sealedUids = ({ arena }: ReturnType<typeof activeStage>) => {
  const { enemies } = arena.sim.snapshot
  return Array.from({ length: enemies.count }, (_, slot) => slot)
    .filter((slot) => (enemies.flags[slot]! & ENTITY_FLAGS.sealed) !== 0)
    .map((slot) => enemies.uid[slot]!)
    .sort((left, right) => left - right)
}

const burstOfSeal = (frame: Frame) => frame.events.some(({ type }) => type === 'skillStrikeLanded')

describe('the seal flag', () => {
  test('goes on with the seal, moves to the foes it spreads to and off after the burst', () => {
    const scene = activeStage('chuTuocAn', 'chuTuocAn-a', STAGES.chuTuocAn)
    const [first, second, third] = scene.enemies

    scene.runUntil(() => sealedUids(scene).length > 0)
    expect(sealedUids(scene)).toEqual([first!.uid])

    scene.runUntil(burstOfSeal)
    scene.run(1)
    expect(sealedUids(scene)).toEqual([second!.uid, third!.uid].sort((left, right) => left - right))

    scene.runUntil(burstOfSeal)
    scene.run(1)
    expect(sealedUids(scene)).toEqual([])
  })

  test('takes the seal away and bursts it once when its foe dies', () => {
    const scene = activeStage('chuTuocAn', null, [{ dx: 70, dz: 0 }, { dx: -300, dz: 0 }])
    scene.runUntil(() => sealedUids(scene).length > 0)
    const slot = slotOfEnemy(scene.arena.sim.snapshot, scene.enemies[0]!.uid)

    scene.arena.rt.enemies.hp[slot] = 0
    const frames = scene.run(seconds(0.5))
    const bursts = playedBy(frames, sheetKey('fire/burst'))
      .filter((clip) => Math.round(radiusAt('fire/burst', clip)) === 48)

    expect(frames.filter(burstOfSeal)).toHaveLength(1)
    expect(bursts).toHaveLength(1)
    expect(drawnWith(frames.at(-1)!, sheetKey('fire/chuTuocAn'))).toEqual([])
  })
})

describe('fire on the ground', () => {
  const flooded = (count: number) => {
    const scene = stage(bareBuild(), [])
    const world = scene.context.world as WorldSnapshot
    Object.assign(world, { effectKinds: ['hoaVuManThien'] })
    world.fields.count = count
    for (let slot = 0; slot < count; slot++) {
      world.fields.uid[slot] = slot + 1
      world.fields.x[slot] = slot * 30
      world.fields.radius[slot] = 120
      world.fields.remainingRatio[slot] = 1
    }
    return scene.draw({ warnings: [{ left: -200, right: 200, top: -200, bottom: 200 }] }).sprites
  }

  const twins = (kind: string, ratios: readonly number[], apart = 0) => {
    const scene = stage(bareBuild(), [])
    const world = scene.context.world as WorldSnapshot
    Object.assign(world, { effectKinds: [kind] })
    world.fields.count = ratios.length
    ratios.forEach((ratio, slot) => {
      world.fields.uid[slot] = slot + 1
      world.fields.x[slot] = slot * apart
      world.fields.radius[slot] = 120
      world.fields.remainingRatio[slot] = ratio
    })
    return scene.draw().sprites
  }

  test.each([
    ['hoaVuManThien', [1, 1]],
    ['cuuDuongLienHoa', [0.5, 1]],
  ] as const)('paints one full ring for twin %s fields with %j of their life left', (kind, ratios) => {
    const rings = drawnWith({ sprites: twins(kind, ratios) }, sheetKey('fire/ring'))

    expect(rings).toHaveLength(1)
    expect(rings[0]!.options.alpha!).toBeCloseTo(0.68)
  })

  test('counts lotus patches less than 1 su apart as one place', () => {
    const rings = drawnWith({ sprites: twins('cuuDuongLienHoa', [0.5, 1], 0.9) }, sheetKey('fire/ring'))

    expect(rings).toHaveLength(1)
    expect(rings[0]!.options.alpha!).toBeCloseTo(0.68)
    expect(drawnWith({ sprites: twins('cuuDuongLienHoa', [0.5, 1], 1) }, sheetKey('fire/ring'))).toHaveLength(2)
  })

  test('stays under the boss warning with all 32 fields up', () => {
    const sprites = flooded(MAX_ACTIVE_FIELDS)
    const warning = LAYER_ORDER.indexOf('telegraphs')

    expect(drawnWith({ sprites }, sheetKey('fire/ring'))).toHaveLength(MAX_ACTIVE_FIELDS)
    expect(sprites.every(({ layer }) => LAYER_ORDER.indexOf(layer) < warning)).toBe(true)
  })

  test('fades every field once more than twelve burn together', () => {
    const [few] = drawnWith({ sprites: flooded(12) }, sheetKey('fire/ring'))
    const [many] = drawnWith({ sprites: flooded(13) }, sheetKey('fire/ring'))

    expect(many!.options.alpha!).toBeCloseTo(few!.options.alpha! * 0.6)
  })

  test.each([
    ['hoaVuManThien', null],
    ['xichViemXung', 'xichViemXung-a'],
    ['cuuDuongLienHoa', null],
  ] as const)('keeps the boundary of %s under reduced motion', (skillId, variantId) => {
    const scene = activeStage(skillId, variantId)
    scene.runUntil(fieldIsUp(scene))

    expect(scene.draw({ calm: true }).outlines).toBeGreaterThan(0)
  })
})

describe('a look registered for another skill', () => {
  const originals = { field: FIELD_LOOKS.hoaVuManThien, blade: BLADE_LOOKS.cuuDuongLienHoa }
  afterEach(() => {
    FIELD_LOOKS.hoaVuManThien = originals.field
    BLADE_LOOKS.cuuDuongLienHoa = originals.blade
  })

  test('draws its field and hears it expire', () => {
    const seen: unknown[] = []
    FIELD_LOOKS.hoaVuManThien = {
      draw: (_layers, _frame, { radius }) => seen.push(['draw', radius]),
      expired: (_frame, { skillId }) => seen.push(['expired', skillId]),
    }
    const scene = stage(bareBuild(), [])
    const world = scene.context.world as WorldSnapshot
    Object.assign(world, { effectKinds: ['hoaVuManThien'] })
    world.fields.count = 1
    world.fields.uid[0] = 5
    world.fields.radius[0] = 90

    expect(scene.draw().drawn.has(fieldKey(5))).toBe(true)
    world.fields.count = 0
    scene.draw()

    expect(seen).toEqual([['draw', 90], ['expired', 'hoaVuManThien']])
  })

  test('draws its own blades and hears them end', () => {
    const seen: unknown[] = []
    BLADE_LOOKS.cuuDuongLienHoa = {
      draw: (_layers, _frame, slots) => seen.push(['draw', [...slots]]),
      ended: (_frame, sightings) => seen.push(['ended', sightings.length]),
    }
    const scene = stage(bareBuild(), [])
    const world = scene.context.world as WorldSnapshot
    Object.assign(world, { effectKinds: ['cuuDuongLienHoa'] })
    const { projectiles } = world
    projectiles.count = 2
    projectiles.uid.set([9, 3])
    projectiles.passive.fill(1, 0, 2)
    projectiles.radius.fill(12, 0, 2)

    expect([...scene.draw().drawn]).toEqual([3, 9])
    projectiles.count = 0
    scene.draw()

    expect(seen).toEqual([['draw', [1, 0]], ['ended', 0], ['draw', []], ['ended', 2]])
  })
})

describe('the chain', () => {
  test('still reaches the spot of a foe it kills on the way', () => {
    const scene = activeStage('lienLoi', null, [FOES[0]!, { ...FOES[1]!, hp: 1 }, FOES[2]!])
    const frames = scene.run(seconds(0.5))
    const hit = frames.find(({ events }) => events.some(({ type }) => type === 'enemyDamaged'))!
    const chests = hit.events.flatMap((event) =>
      event.type === 'enemyDamaged' ? [{ x: toStage(event.x, event.z).x, y: toStage(event.x, event.z).y - foeHip(DUMMY) }] : [],
    )
    const contacts = hit.clips.filter(({ book }) => book === BOOKS.burst)

    expect(hit.events.some(({ type }) => type === 'enemyKilled')).toBe(true)
    expect(contacts.map(({ at }) => at)).toEqual(chests)
    expect(hit.clips.filter(({ book }) => book === BOOKS.bolt)).toHaveLength(chests.length)
    expect(contacts.every(({ follow }) => !follow)).toBe(true)
  })
})

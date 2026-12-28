import { describe, expect, test } from 'vitest'
import { BOOKS } from '../../src/art/effects/flipbook.ts'
import { HIP_ABOVE_FEET } from '../../src/art/figures/hero.ts'
import { drawFields } from '../../src/battle/draw/fields.ts'
import { drawProjectiles } from '../../src/battle/draw/projectiles.ts'
import { fieldKey } from '../../src/battle/effects/skillEntities.ts'
import { toStage } from '../../src/shell/groundProjection.ts'
import { seconds } from '../unit/legendary.harness.ts'
import {
  activeStage,
  FOES,
  learned,
  radiusDrawn,
  sheetKey,
  type Frame,
} from './huyenLoiStage.ts'
import { recordLayers } from './recorder.ts'

const playedBy = (frames: readonly Frame[], key: string) =>
  frames.flatMap(({ clips }) => clips.filter(({ book }) => book.key === key))

const drawnWith = (frame: Pick<Frame, 'sprites'>, key: string) => frame.sprites.filter((sprite) => sprite.key === key)

const fieldIsUp = (scene: ReturnType<typeof activeStage>) => () => scene.arena.sim.snapshot.fields.count > 0
const fieldIsGone = (scene: ReturnType<typeof activeStage>) => () => scene.arena.sim.snapshot.fields.count === 0

describe('fields drawn from the snapshot', () => {
  test('keeps the path a field was cast on until the field ends', () => {
    const scene = activeStage('tranPhu', 'tranPhu-b')
    scene.runUntil(fieldIsUp(scene))
    scene.context.build = { activeSkills: [learned('tranPhu', 'tranPhu-a')], buffSkills: [] }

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
})

describe('the chain', () => {
  test('still reaches the spot of a foe it kills on the way', () => {
    const scene = activeStage('lienLoi', null, [FOES[0]!, { ...FOES[1]!, hp: 1 }, FOES[2]!])
    const frames = scene.run(seconds(0.5))
    const hit = frames.find(({ events }) => events.some(({ type }) => type === 'enemyDamaged'))!
    const chests = hit.events.flatMap((event) =>
      event.type === 'enemyDamaged' ? [{ x: toStage(event.x, event.z).x, y: toStage(event.x, event.z).y - HIP_ABOVE_FEET }] : [],
    )
    const contacts = hit.clips.filter(({ book }) => book === BOOKS.burst)

    expect(hit.events.some(({ type }) => type === 'enemyKilled')).toBe(true)
    expect(contacts.map(({ at }) => at)).toEqual(chests)
    expect(hit.clips.filter(({ book }) => book === BOOKS.bolt)).toHaveLength(chests.length)
    expect(contacts.every(({ follow }) => !follow)).toBe(true)
  })
})

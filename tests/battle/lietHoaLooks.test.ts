import { describe, expect, test } from 'vitest'
import type { SheetName } from '../../src/art/effects/vfxSheets.ts'
import { effectsOf } from '../../src/battle/effects/combatEffects.ts'
import type { EffectContext } from '../../src/battle/effects/effectTypes.ts'
import { drawHeroAuras } from '../../src/battle/effects/heroAuras.ts'
import type { SheetClip } from '../../src/battle/effects/sheetClips.ts'
import { createSkillMemory, recordOf } from '../../src/battle/effects/skillMemory.ts'
import type { SimEvent } from '../../src/contracts/simEvents.ts'
import type { BuffSkillId } from '../../src/contracts/skills.ts'
import { createWorldSnapshot } from '../../src/contracts/snapshot.ts'
import { DEPTH_SCALE, stageAngleOfGround, toStage } from '../../src/shell/groundProjection.ts'
import { DUMMY, seconds } from '../unit/legendary.harness.ts'
import { bareBuild } from './bareBuild.ts'
import { activeStage, buffStage, clipsOf, foeHip, learned, radiusDrawn, sheetKey } from './huyenLoiStage.ts'
import {
  ACTIVES,
  BUFFS,
  castOnce,
  clipRadii,
  clipsIn,
  firstPerSpot,
  HERO_CHEST,
  phaseOf,
  projectilesOf,
  radiusOf,
  SIGNATURE,
  spritesIn,
  STAGES,
} from './lietHoaStage.ts'
import { recordLayers } from './recorder.ts'

function slashingThrough({ world, memory }: EffectContext, uid: number, x: number): void {
  const { enemies, projectiles } = world
  enemies.count = 1
  enemies.uid[0] = uid
  enemies.x[0] = x
  enemies.radius[0] = 16
  projectiles.count = 1
  projectiles.passive[0] = 1
  projectiles.x[0] = x
  projectiles.radius[0] = 40
  projectiles.kindIndex[0] = 0
  Object.assign(world, { effectKinds: ['cuuDuongLienHoa'] })
  memory.lotusCasts.push(world.tick)
}

function unprojected({ matrix }: SheetClip, x: number, y: number) {
  const { spin, scaleX, scaleY, tilt } = matrix!
  const tilted = {
    x: x * Math.cos(tilt) - y * Math.sin(tilt),
    y: x * Math.sin(tilt) + y * Math.cos(tilt),
  }
  const sized = { x: tilted.x * scaleX, y: tilted.y * scaleY }
  const onScreen = {
    x: sized.x * Math.cos(spin) - sized.y * Math.sin(spin),
    y: sized.x * Math.sin(spin) + sized.y * Math.cos(spin),
  }
  return { angle: Math.atan2(onScreen.y / DEPTH_SCALE, onScreen.x), length: Math.hypot(onScreen.x, onScreen.y / DEPTH_SCALE) }
}

describe('looks read from the rule', () => {
  test.each(['hoaTienLienChau', 'phiDaoHoiToan', 'xichViemXung', 'cuuDuongLienHoa'] as const)(
    '%s draws one sprite for each projectile in flight',
    (skillId) => {
      const spec = ACTIVES.find(({ id }) => id === skillId)!
      for (const path of [null, ...spec.variants.map(({ id }) => id)]) {
        const scene = activeStage(skillId, path, STAGES[skillId])
        let flown = 0
        for (let tick = 0; tick < seconds(5); tick++) {
          const [frame] = scene.run(1)
          const flying = projectilesOf(scene, skillId).length
          flown = Math.max(flown, flying)
          expect(spritesIn(frame!, SIGNATURE[skillId]!)).toHaveLength(flying)
        }
        expect(flown).toBeGreaterThan(0)
      }
    },
  )

  test.each([
    ['hoaVuManThien', null],
    ['hoaVuManThien', 'hoaVuManThien-a'],
    ['xichViemXung', 'xichViemXung-a'],
    ['phuongHoangNietBan', 'phuongHoangNietBan-a'],
    ['cuuDuongLienHoa', null],
  ] as const)('%s rings every fire field at the field radius (%s)', (skillId, path) => {
    const scene = activeStage(skillId, path, STAGES[skillId])
    let ringed = 0
    for (let tick = 0; tick < seconds(5); tick++) {
      const [frame] = scene.run(1)
      const { fields } = scene.arena.sim.snapshot
      const footprints = Array.from({ length: fields.count }, (_, slot) =>
        ({ x: fields.x[slot]!, z: fields.z[slot]!, radius: fields.radius[slot]! }))
      const distinct = new Set(footprints.map(({ x, z, radius }) => `${x}:${z}:${radius}`))
      const rings = spritesIn(frame!, 'fire/ring')
      ringed += rings.length

      expect(rings).toHaveLength(distinct.size)
      for (const ring of rings) {
        const match = footprints.find(({ x, z }) => toStage(x, z).x === ring.x && toStage(x, z).y === ring.y)
        expect(radiusDrawn('fire/ring', ring)).toBeCloseTo(match!.radius, 3)
      }
    }
    expect(ringed).toBeGreaterThan(0)
  })

  test.each([null, 'hoaLienTram-a', 'hoaLienTram-b'] as const)(
    'hoaLienTram covers the angle and reach of the cast (%s)',
    (path) => {
      const { frames } = castOnce('hoaLienTram', path, seconds(0.3))
      const cast = frames.flatMap((frame) => phaseOf(frame, 'hoaLienTram', 'active') ?? [])[0]!
      const [sweep] = clipsIn(frames, 'fire/hoaLienTram')
      const { range: reach, facingRadians: facing, coneHalfAngleRadians: half } = cast
      const corners = [
        [reach, 0, facing],
        [reach * Math.cos(half), reach * Math.sin(half) * DEPTH_SCALE, facing + half],
      ] as const

      expect(sweep!.wedge).toBe(half)
      for (const [x, y, angle] of corners) {
        const ground = unprojected(sweep!, x, y)
        expect(Math.atan2(Math.sin(ground.angle - angle), Math.cos(ground.angle - angle))).toBeCloseTo(0, 4)
        expect(ground.length).toBeCloseTo(reach, 3)
      }
    },
  )

  test('flares fire/cast at the chest through the windup', () => {
    const scene = activeStage('phuongHoangNietBan', null)
    const frames = scene.runUntil((frame) => phaseOf(frame, 'phuongHoangNietBan', 'windup') !== undefined)
    const [flare] = clipsIn(frames, 'fire/cast')

    expect(flare).toMatchObject({ follow: true, at: { x: 0, y: -HERO_CHEST }, life: 0.5 })
    expect(radiusOf('fire/cast', flare!)).toBeCloseTo(36)
  })

  test('heads arrows along their flight at feet minus 42', () => {
    const scene = activeStage('hoaTienLienChau', null)
    const frames = scene.runUntil((frame) => spritesIn(frame, 'fire/hoaTienLienChau').length > 0)
    const { projectiles } = scene.arena.sim.snapshot
    const slot = projectilesOf(scene, 'hoaTienLienChau')[0]!
    const [arrow] = spritesIn(frames.at(-1)!, 'fire/hoaTienLienChau')

    expect(arrow!.x).toBeCloseTo(projectiles.x[slot]!, 3)
    expect(arrow!.y).toBeCloseTo(projectiles.z[slot]! * DEPTH_SCALE - 42, 3)
    expect(arrow!.options.angle).toBeCloseTo(stageAngleOfGround(projectiles.facingRadians[slot]!))
  })

  test('sets the seal of chuTuocAn on the chest of its foe', () => {
    const scene = castOnce('chuTuocAn', null, seconds(0.3), [{ dx: 70, dz: 0 }])
    const [seal] = spritesIn(scene.frames.at(-1)!, 'fire/chuTuocAn')
    const { slot } = scene.enemies[0]!
    const feet = toStage(scene.arena.rt.enemies.buffer.x[slot]!, scene.arena.rt.enemies.buffer.z[slot]!)

    expect(seal).toMatchObject({ x: feet.x, y: feet.y - foeHip(DUMMY) })
    expect(Math.round(radiusDrawn('fire/chuTuocAn', seal!))).toBe(32)
  })

  test.each([
    [1.2, 'fire/burst', 54],
    [1.5, 'fire/blast', 67.5],
  ] as const)('bursts a lotus contact scaled %s as %s of radius %s', (radiusScale, sheet, radius) => {
    const context: EffectContext = {
      world: createWorldSnapshot(),
      build: bareBuild({ activeSkills: [learned('cuuDuongLienHoa', null)] }),
      quality: 'medium',
      reducedMotion: false,
      memory: createSkillMemory(),
    }
    recordOf(context.memory, context.build, 'cuuDuongLienHoa').radiusScale = radiusScale
    slashingThrough(context, 1, 50)
    const hit: SimEvent = {
      type: 'enemyDamaged', skillId: 'cuuDuongLienHoa', enemyUid: 1, x: 50, z: 0, amount: 1, critical: false,
      element: 'hoa',
    }
    const [burst, ...others] = clipsOf(effectsOf(hit, context)).filter(({ book }) => book.key === sheetKey(sheet))

    expect(others).toEqual([])
    expect(radiusOf(sheet, burst!)).toBeCloseTo(radius)
  })
})

describe('fire buffs worn by the hero', () => {
  const worn = (skillId: BuffSkillId, battleMs: number) => {
    const world = createWorldSnapshot()
    world.hero.x = world.hero.previousX = 200
    world.hero.z = world.hero.previousZ = 100
    world.hero.buffRemainingSeconds[0] = 3
    const record = recordLayers()
    drawHeroAuras(record.layers, world, [{ skillId, level: 1 }], {
      nowMs: battleMs,
      alpha: 1,
      warnings: [],
      lean: false,
      calm: false,
      reduceFlash: false,
    })
    const sprites = (['playerFields', 'groundEffects', 'air'] as const).flatMap((layer) =>
      record.drawn(layer).flatMap((item) => (item.kind === 'sprite' ? [item] : [])),
    )
    const of = (sheet: SheetName) => firstPerSpot(sprites.filter(({ key }) => key === sheetKey(sheet)))
    return { of, feet: toStage(200, 100) }
  }

  test('every buff wears its own art', () => {
    const sheets: Record<string, SheetName> = {
      phanThanQuyet: 'fire/burning',
      nhienHuyetCong: 'fire/nhienHuyetCong',
      duongViemHoTam: 'fire/duongViemHoTam',
    }

    expect(Object.keys(sheets).sort()).toEqual([...BUFFS].sort())
    for (const buff of BUFFS) expect(worn(buff, 0).of(sheets[buff]!).length).toBeGreaterThan(0)
  })

  test('circles three flames on the ring of phanThanQuyet', () => {
    const { of, feet } = worn('phanThanQuyet', 600)
    const [ring] = of('fire/ring')
    const flames = of('fire/burning')

    expect(ring).toMatchObject({ x: feet.x, y: feet.y })
    expect(radiusDrawn('fire/ring', ring!)).toBeCloseTo(120)
    expect(ring!.options.alpha).toBeCloseTo(0.75)
    expect(flames).toHaveLength(3)
    flames.forEach(({ x, y }, wisp) => {
      const angle = 2 * Math.PI * (600 / 2400 + wisp / 3)
      expect(x).toBeCloseTo(feet.x + 120 * Math.cos(angle))
      expect(y).toBeCloseTo(feet.y + 120 * Math.sin(angle) * DEPTH_SCALE)
    })
  })

  test.each([
    ['nhienHuyetCong', 'fire/nhienHuyetCong', 31, 0.82],
    ['duongViemHoTam', 'fire/duongViemHoTam', 52, 0.8],
  ] as const)('wears %s on the chest', (skillId, sheet, radius, alpha) => {
    const { of, feet } = worn(skillId, 0)
    const [flame] = of(sheet)

    expect(flame).toMatchObject({ x: feet.x, y: feet.y - HERO_CHEST })
    expect(radiusDrawn(sheet, flame!)).toBeCloseTo(radius)
    expect(flame!.options.alpha).toBeCloseTo(alpha)
  })

  test('flares nhienHuyetCong at the hero when it starts', () => {
    const context: EffectContext = {
      world: createWorldSnapshot(),
      build: bareBuild({ buffSkills: [{ skillId: 'nhienHuyetCong', level: 1 }] }),
      quality: 'medium',
      reducedMotion: false,
      memory: createSkillMemory(),
    }
    const started: SimEvent = { type: 'buffStarted', skillId: 'nhienHuyetCong', radiusScale: 1 }
    const flare = clipsOf(effectsOf(started, context)).find(({ book }) => book.key === sheetKey('fire/cast'))!

    expect(radiusOf('fire/cast', flare)).toBeCloseTo(44)
    expect(flare).toMatchObject({ follow: true, at: { x: 0, y: -HERO_CHEST }, life: 0.32 })
  })

  test('bursts duongViemHoTam once when the hero drops below 40% health', () => {
    const scene = buffStage('duongViemHoTam', [{ dx: 60, dz: 0 }])
    scene.arena.run(1, { buffSlot0: true })
    const before = scene.run(seconds(0.5))
    const { hero } = scene.arena.sim.snapshot
    scene.arena.rt.hero.hp = scene.arena.rt.hero.maxHp * 0.39
    const after = scene.run(seconds(1))

    expect(clipsIn(before, 'fire/blast')).toEqual([])
    expect(clipRadii(after, 'fire/blast')).toEqual([95])
    expect(clipsIn(after, 'fire/blast')[0]!.at).toEqual(toStage(hero.x, hero.z))
  })
})

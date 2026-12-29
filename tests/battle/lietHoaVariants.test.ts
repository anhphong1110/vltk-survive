import { describe, expect, test } from 'vitest'
import { affixBit } from '../../src/contracts/enemies.ts'
import type { ActiveSkillId, SkillVariantId } from '../../src/contracts/skills.ts'
import { DEPTH_SCALE, toStage } from '../../src/shell/groundProjection.ts'
import { seconds } from '../unit/legendary.harness.ts'
import { activeStage, radiusDrawn, sheetKey, silhouette } from './huyenLoiStage.ts'
import {
  ACTIVES,
  castOnce,
  clipRadii,
  clipsIn,
  feetOf,
  mostAtOnce,
  phaseOf,
  radiusOf,
  runsOf,
  SIGNATURE,
  spriteRadii,
  spritesIn,
  STAGES,
  woundedCast,
} from './lietHoaStage.ts'

interface PathLook {
  skillId: ActiveSkillId
  shows(): void
}

const DEFINING: Record<string, PathLook> = {
  'hoaTienLienChau-a': {
    skillId: 'hoaTienLienChau',
    shows: () => {
      const { frames } = castOnce('hoaTienLienChau', 'hoaTienLienChau-a', seconds(0.3))
      const widest = frames.find((frame) => spritesIn(frame, 'fire/hoaTienLienChau').length === 3)!
      const angles = spritesIn(widest, 'fire/hoaTienLienChau').map(({ options }) => options.angle!)

      expect(spriteRadii(widest, 'fire/hoaTienLienChau')).toEqual([16, 16, 16])
      expect(Math.max(...angles) - Math.min(...angles)).toBeGreaterThan(0.15)
    },
  },
  'hoaTienLienChau-b': {
    skillId: 'hoaTienLienChau',
    shows: () => {
      const { frames } = castOnce('hoaTienLienChau', 'hoaTienLienChau-b', seconds(0.3), [{ dx: 300, dz: 0 }])

      expect(mostAtOnce(frames, 'fire/hoaTienLienChau')).toBe(5)
    },
  },
  'phiDaoHoiToan-a': {
    skillId: 'phiDaoHoiToan',
    shows: () => {
      const { frames } = castOnce('phiDaoHoiToan', 'phiDaoHoiToan-a', seconds(0.3))

      expect(mostAtOnce(frames, 'fire/phiDaoHoiToan')).toBe(3)
    },
  },
  'phiDaoHoiToan-b': {
    skillId: 'phiDaoHoiToan',
    shows: () => {
      const { frames } = castOnce('phiDaoHoiToan', 'phiDaoHoiToan-b', seconds(1.5))
      const drawn = frames.flatMap((frame) => spritesIn(frame, 'fire/phiDaoHoiToan'))
      const spins = drawn.filter((sprite, index) => {
        const last = drawn[index - 1]
        return last && sprite.x === last.x && sprite.y === last.y && sprite.options.angle !== last.options.angle
      })

      expect(mostAtOnce(frames, 'fire/phiDaoHoiToan')).toBe(1)
      expect(Math.round(radiusDrawn('fire/phiDaoHoiToan', drawn[0]!))).toBe(26)
      expect(spins.length).toBeGreaterThan(10)
    },
  },
  'viemBocTram-a': {
    skillId: 'viemBocTram',
    shows: () => {
      const { frames } = castOnce('viemBocTram', 'viemBocTram-a', seconds(0.5))
      const kills = frames.flatMap(({ events }) => events.filter(({ type }) => type === 'enemyKilled'))

      expect(kills).toHaveLength(1)
      expect(clipRadii(frames, 'fire/blast')).toEqual([90])
    },
  },
  'viemBocTram-b': {
    skillId: 'viemBocTram',
    shows: () => {
      const healthy = castOnce('viemBocTram', 'viemBocTram-b', seconds(0.5), [{ dx: 60, dz: 0 }])
      const cuts = clipsIn(healthy.frames, 'fire/viemBocTram')
      const dying = woundedCast('viemBocTram', 'viemBocTram-b', 0.3)
      const narrowed = clipsIn(dying.frames, 'fire/viemBocTram')

      expect(cuts).toHaveLength(2)
      expect(Math.abs(cuts[0]!.angle! - cuts[1]!.angle!)).toBeCloseTo(Math.PI)
      expect(cuts.map(({ matrix }) => matrix)).toEqual([undefined, undefined])
      expect(narrowed.map(({ matrix }) => matrix!.scaleY)).toEqual([0.7, 0.7])
      expect(clipRadii(dying.frames, 'fire/burst')).toContain(26)
      expect(clipRadii(healthy.frames, 'fire/burst')).not.toContain(26)
    },
  },
  'hoaVuManThien-a': {
    skillId: 'hoaVuManThien',
    shows: () => {
      const { frames } = castOnce('hoaVuManThien', 'hoaVuManThien-a', seconds(4))
      const late = frames.at(-1)!

      expect(spriteRadii(frames.at(-1 - seconds(3))!, 'fire/ring')).toContain(140)
      expect(spriteRadii(late, 'fire/ring')).toEqual([140])
      expect(spriteRadii(late, 'fire/scorch')).toEqual([140])
      expect(spritesIn(late, 'fire/hoaVuManThien')).toEqual([])
    },
  },
  'hoaVuManThien-b': {
    skillId: 'hoaVuManThien',
    shows: () => {
      const scene = castOnce('hoaVuManThien', 'hoaVuManThien-b', seconds(1))
      const { fields } = scene.arena.sim.snapshot
      const centre = toStage(fields.x[0]!, fields.z[0]!)
      const landings = clipsIn(scene.frames, 'fire/burst').filter((clip) => radiusOf('fire/burst', clip) < 23)

      expect(landings.length).toBeGreaterThan(2)
      for (const { at } of landings) {
        expect(Math.hypot(at.x - centre.x, (at.y - centre.y) / DEPTH_SCALE)).toBeLessThanOrEqual(58 * 0.12 + 1e-6)
      }
      expect(spriteRadii(scene.frames.at(-1)!, 'fire/hoaVuManThien')).toEqual([24])
    },
  },
  'xichViemXung-a': {
    skillId: 'xichViemXung',
    shows: () => {
      const { frames } = castOnce('xichViemXung', 'xichViemXung-a', seconds(1))
      const trail = spritesIn(frames.at(-1)!, 'fire/ring')

      expect(trail.length).toBeGreaterThan(1)
      expect(spriteRadii(frames.at(-1)!, 'fire/ring').every((radius) => radius === 34)).toBe(true)
      expect(trail.map(({ options }) => options.alpha)).toEqual(trail.map(() => 0.44))
    },
  },
  'xichViemXung-b': {
    skillId: 'xichViemXung',
    shows: () => {
      const { frames } = castOnce('xichViemXung', 'xichViemXung-b', seconds(1))

      expect(runsOf(frames, 'fire/xichViemXung')).toBe(2)
    },
  },
  'phuongHoangNietBan-a': {
    skillId: 'phuongHoangNietBan',
    shows: () => {
      const { frames } = castOnce('phuongHoangNietBan', 'phuongHoangNietBan-a', seconds(1))

      expect(clipRadii(frames, 'fire/phuongHoangNietBan')).toEqual([102])
      expect(clipRadii(frames, 'fire/blast')).toEqual([130])
      expect(spriteRadii(frames.at(-1)!, 'fire/ring')).toEqual([110])
      expect(spriteRadii(frames.at(-1)!, 'fire/scorch')).toEqual([110])
    },
  },
  'phuongHoangNietBan-b': {
    skillId: 'phuongHoangNietBan',
    shows: () => {
      const low = woundedCast('phuongHoangNietBan', 'phuongHoangNietBan-b', 0.25)
      const high = woundedCast('phuongHoangNietBan', 'phuongHoangNietBan-b', 0.9)

      expect(clipRadii(low.frames, 'fire/phuongHoangNietBan')).toEqual([94])
      expect(clipRadii(low.frames, 'fire/burst')).toContain(38)
      expect(clipRadii(high.frames, 'fire/burst')).not.toContain(38)
    },
  },
  'hoaLienTram-a': {
    skillId: 'hoaLienTram',
    shows: () => {
      const { frames } = castOnce('hoaLienTram', 'hoaLienTram-a', seconds(0.4))
      const [first, second, ...rest] = clipsIn(frames, 'fire/hoaLienTram')

      expect(rest).toEqual([])
      expect([first!.wedge, second!.wedge]).toEqual([Math.PI / 2, Math.PI / 2])
      expect([first!.delay, second!.delay]).toEqual([0, 0.2])
      expect(Math.sign(first!.matrix!.scaleX * first!.matrix!.scaleY))
        .toBe(-Math.sign(second!.matrix!.scaleX * second!.matrix!.scaleY))
    },
  },
  'hoaLienTram-b': {
    skillId: 'hoaLienTram',
    shows: () => {
      const struck = (armored: boolean) => {
        const scene = activeStage('hoaLienTram', 'hoaLienTram-b', [{ dx: 100, dz: 0 }])
        if (armored) scene.arena.rt.enemies.buffer.affixMask[scene.enemies[0]!.slot]! |= affixBit('hoGiap')
        const frames = scene.runUntil((frame) => phaseOf(frame, 'hoaLienTram', 'active') !== undefined)
        return [...frames, ...scene.run(seconds(0.5))]
      }
      const sparks = (armored: boolean) => clipRadii(struck(armored), 'fire/burst').filter((radius) => radius === 26)

      expect(clipsIn(struck(false), 'fire/hoaLienTram')).toHaveLength(1)
      expect(sparks(true).length).toBeGreaterThan(sparks(false).length)
    },
  },
  'chuTuocAn-a': {
    skillId: 'chuTuocAn',
    shows: () => {
      const { frames } = castOnce('chuTuocAn', 'chuTuocAn-a', seconds(2))

      expect(mostAtOnce(frames, 'fire/chuTuocAn')).toBe(2)
    },
  },
  'chuTuocAn-b': {
    skillId: 'chuTuocAn',
    shows: () => {
      const exploded = (variantId: SkillVariantId) => {
        const scene = castOnce('chuTuocAn', variantId, seconds(2))
        const cast = scene.frames.find((frame) => phaseOf(frame, 'chuTuocAn', 'active'))!.tick
        const landed = scene.frames.find(({ events }) => events.some(({ type }) => type === 'skillStrikeLanded'))!
        return { after: landed.tick - cast, frames: scene.frames }
      }

      const fast = exploded('chuTuocAn-b')
      const turns = fast.frames.flatMap((frame) => spritesIn(frame, 'fire/chuTuocAn').map((sprite) => sprite.frame))

      expect(fast.after).toBeLessThan(exploded('chuTuocAn-a').after)
      expect(mostAtOnce(fast.frames, 'fire/chuTuocAn')).toBe(1)
      expect(new Set(turns.slice(0, 16)).size).toBeGreaterThanOrEqual(6)
    },
  },
  'cuuDuongLienHoa-a': {
    skillId: 'cuuDuongLienHoa',
    shows: () => {
      const { frames } = castOnce('cuuDuongLienHoa', 'cuuDuongLienHoa-a', seconds(4.6))
      const sparks = frames.find((frame) =>
        frame.sprites.some(({ key, layer }) => key === sheetKey('fire/cuuDuongLienHoa') && layer === 'projectiles'))!
      const orbiting = frames[frames.findIndex((frame) => phaseOf(frame, 'cuuDuongLienHoa', 'active')) + 10]!

      expect(spriteRadii(orbiting, 'fire/cuuDuongLienHoa')).toEqual(Array(6).fill(40))
      expect(spriteRadii(sparks, 'fire/cuuDuongLienHoa')).toEqual(Array(6).fill(12))
    },
  },
  'cuuDuongLienHoa-b': {
    skillId: 'cuuDuongLienHoa',
    shows: () => {
      const scene = castOnce('cuuDuongLienHoa', 'cuuDuongLienHoa-b', seconds(2))
      const pulses = clipsIn(scene.frames, 'fire/ring')

      expect(spriteRadii(scene.frames.at(-1)!, 'fire/cuuDuongLienHoa')).toEqual([35, 35, 35])
      expect(pulses.length).toBeGreaterThan(0)
      for (const pulse of pulses) {
        expect(pulse).toMatchObject({ alpha: 0.52, life: 0.24, at: feetOf(scene) })
        expect(radiusOf('fire/ring', pulse)).toBeCloseTo(42)
      }
    },
  },
}

describe('every Liệt Hỏa skill and path has its own look', () => {
  test('names a defining visual for every level four path', () => {
    const paths = ACTIVES.flatMap(({ variants }) => variants.map(({ id }) => id))

    expect(paths).toHaveLength(18)
    expect(Object.keys(DEFINING).sort()).toEqual([...paths].sort())
  })

  test.each(ACTIVES.flatMap(({ id, variants }) =>
    [null, ...variants.map((variant) => variant.id)].map((path) => [path ?? id, id, path] as const),
  ))('%s draws its own sheet', (_name, skillId, path) => {
    const { frames } = castOnce(skillId, path, seconds(1.5))
    const key = sheetKey(SIGNATURE[skillId]!)

    expect(frames.some(({ clips, sprites }) =>
      clips.some(({ book }) => book.key === key) || sprites.some((sprite) => sprite.key === key))).toBe(true)
  })

  test.each(Object.entries(DEFINING))('%s draws its defining visual', (_path, { shows }) => shows())

  test.each(ACTIVES.map(({ id, variants }) => [id, variants.map((variant) => variant.id)] as const))(
    '%s looks different on each level four path',
    (skillId, variants) => {
      const looks = [null, ...variants].map((path) =>
        JSON.stringify(silhouette(activeStage(skillId, path, STAGES[skillId]).run(seconds(6)))))

      expect(new Set(looks).size).toBe(3)
    },
  )
})

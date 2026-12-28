import { existsSync, readFileSync } from 'node:fs'
import { beforeAll, describe, expect, test } from 'vitest'
import { filesOf, type ArtGroup } from '../../src/art/artGroups.ts'
import { useHeroFrames } from '../../src/art/figures/hero.ts'
import { foeSheetFiles, type FoeName } from '../../src/art/foes/sheetFiles.ts'
import { foeArt } from '../../src/art/manifest.ts'
import { SCARF_COLORS, tintOf } from '../../src/art/palette.ts'
import { windupPose } from '../../src/battle/draw/windupPose.ts'
import { ELEMENTS } from '../../src/contracts/elements.ts'
import { ENTITY_FLAGS } from '../../src/contracts/snapshot.ts'
import { ALL_BOSSES, ALL_ENEMIES } from '../../src/data/roster.ts'
import { DEPTH_SCALE } from '../../src/shell/groundProjection.ts'
import { foeBodies, foeSprites, foeWorld, ONLY_COMMON, type Foe, type Warning } from './foeStage.ts'

const FRAMES = JSON.parse(readFileSync('src/art/foes/frames.json', 'utf8')) as Record<
  FoeName,
  { cell: number; run: number; windup: number; feetY: number; centerX: number; standingHeight: number }
>
const GROUPS: readonly ArtGroup[] = ['common', 'zone:trucLam', 'zone:trucLamDem', 'zone:coTran', 'zone:tuyetSon', 'zone:maDien']
const { windup, stunned, recentlyHit } = ENTITY_FLAGS

beforeAll(() => {
  useHeroFrames(JSON.parse(readFileSync('public/assets/art/hero/frames.json', 'utf8')))
})

function webpSize(path: string) {
  const bytes = readFileSync(path)
  const chunk = bytes.toString('ascii', 12, 16)
  if (chunk === 'VP8X') return { width: bytes.readUIntLE(24, 3) + 1, height: bytes.readUIntLE(27, 3) + 1 }
  if (chunk === 'VP8 ') return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff }
  const packed = bytes.readUInt32LE(21)
  return { width: (packed & 0x3fff) + 1, height: ((packed >> 14) & 0x3fff) + 1 }
}

const body = (foe: Foe, warnings: readonly Warning[] = [], nowMs = 0) => foeBodies(foeWorld([foe], warnings), undefined, nowMs)[0]!

describe('foe sheets', () => {
  test('give every hostile its own figure', () => {
    const kinds = [...ALL_ENEMIES, ...ALL_BOSSES].map(({ id }) => id)
    const figures = kinds.flatMap((kind) => [...new Set(ELEMENTS.map((element) => foeArt(kind, element).figure))])

    expect(new Set(figures).size).toBe(figures.length)
    expect(figures.sort()).toEqual(Object.keys(FRAMES).sort())
  })

  test('hold as many cells as frames.json lists, art and mask alike', () => {
    for (const [name, { cell, run, windup: windups }] of Object.entries(FRAMES)) {
      const [art, mask] = foeSheetFiles(name as FoeName).map((file) => `public/assets/art/${file}`)
      const size = { width: cell * (run + windups), height: cell }
      expect(existsSync(art!), name).toBe(true)
      expect(webpSize(art!), name).toEqual(size)
      expect(webpSize(mask!), name).toEqual(size)
    }
  })

  test('keep the standing heights the art tool would write back', () => {
    for (const [name, { standingHeight }] of Object.entries(FRAMES)) {
      const settings = JSON.parse(readFileSync(`tools/figure-art/${name}.json`, 'utf8'))
      expect(settings.standingHeight, name).toBe(standingHeight)
    }
  })

  test('are all listed in a loading group', () => {
    const listed = new Set(GROUPS.flatMap(filesOf))

    expect(Object.keys(FRAMES).flatMap((name) => foeSheetFiles(name as FoeName)).filter((file) => !listed.has(file))).toEqual([])
  })

  test.each([
    ['enemy:thietGiac', 'thietGiac', 256],
    ['hanBangTruongLao', 'hanBangTruongLao', 384],
  ] as const)('puts the feet of %s on the ground position', (kind, name, cell) => {
    const [art, mask] = foeSprites(foeWorld([{ kind, x: 40, z: 100, flags: 0, radius: 40 }]))
    const { feetY, centerX, standingHeight } = FRAMES[name]

    for (const sprite of [art!, mask!]) {
      expect([sprite.x, sprite.y]).toEqual([40, 100 * DEPTH_SCALE])
      expect(sprite.options).toMatchObject({ originX: centerX / cell, originY: feetY / cell })
    }
    expect(art!.options.scale! * standingHeight).toBeCloseTo(foeArt(kind, 'kim').heightSu)
    expect([art!.key, mask!.key]).toEqual(foeSheetFiles(name))
  })

  test('runs through the six run cells of a new figure', () => {
    const frames = [0, 100, 200, 300, 400, 500].map((nowMs) =>
      body({ kind: 'enemy:thietGiac', flags: 0, movedX: 5 }, [], nowMs).frame)

    expect(new Set(frames)).toEqual(new Set([0, 1, 2, 3, 4, 5]))
  })

  test.each([
    ['enemy:thietGiac', 6],
    ['enemy:cuocPhi', 0],
  ] as const)('shows the two windup cells of %s over the first and second half of its warning', (kind, first) => {
    const frameAt = (progress: number) => body({ kind }, [{ kind, progress }]).frame

    expect(frameAt(0.2)).toBe(first)
    expect(frameAt(0.8)).toBe(first + 1)
    expect(body({ kind }).frame).toBe(first + 1)
  })

  test('times each foe by its own warning', () => {
    const kind = 'enemy:noTruc'
    const world = foeWorld(
      [{ kind, x: 0, facing: 0.5 }, { kind, x: 300, facing: 2 }],
      [{ kind, x: -500, facing: 2, progress: 0.9 }, { kind, x: -500, facing: 0.5, progress: 0.1 }],
    )

    expect(foeBodies(world).map(({ frame }) => frame)).toEqual([0, 1])
  })

  test('stands still once a winding up foe is stunned', () => {
    const still = body({ kind: 'enemy:cuocPhi', flags: windup | stunned }, [{ kind: 'enemy:cuocPhi' }])

    expect(still).toMatchObject({ key: 'stage/foes.png', frame: 0 })
  })

  test('no longer leans back to wind up, but still does when hit', () => {
    expect(body({ kind: 'enemy:cuocPhi' }).options.angle).toBeCloseTo(0)
    expect(body({ kind: 'enemy:thietGiac' }).options.angle).toBeCloseTo(0)
    expect(body({ kind: 'enemy:cuocPhi', flags: recentlyHit }).options.angle).toBeCloseTo((-14 * Math.PI) / 180)
  })

  test.each([
    ['enemy:cuocPhi', 'thoPhi'],
    ['traiChuHacLam', 'traiChu'],
    ['voDienTongSu', 'voDienTongSu'],
  ] as const)('keeps the size and feet of %s when it takes its windup sheet', (kind, name) => {
    const foe = { kind, x: 30, z: 60 }
    const running = body({ ...foe, flags: 0 })
    const winding = body(foe)
    const { cell, feetY, standingHeight } = FRAMES[name]

    expect(winding.key).toBe(`foes/${name}-windup.webp`)
    expect([winding.x, winding.y]).toEqual([running.x, running.y])
    expect(winding.options.originY).toBeCloseTo(feetY / cell)
    expect(running.options.originY).toBeCloseTo(152 / 160)
    expect(winding.options.scale! * standingHeight).toBeCloseTo(foeArt(kind, 'kim').heightSu)
  })

  test('changes only the scarf colour when the last boss changes element', () => {
    const drawn = ELEMENTS.map((element) => foeSprites(foeWorld(
      [{ kind: 'voDienTongSu', element }],
      [{ kind: 'voDienTongSu', element, shape: 'cone' }],
    )))

    for (const [index, [art, mask]] of drawn.entries()) {
      expect(art).toMatchObject({ key: drawn[0]![0]!.key, frame: drawn[0]![0]!.frame, options: drawn[0]![0]!.options })
      expect(mask!.options.tint).toBe(tintOf(SCARF_COLORS[ELEMENTS[index]!]))
    }
  })
})

describe('windup poses of bosses', () => {
  const boss = 'traiChuHacLam'
  const poseFor = (warnings: readonly Warning[], foe: Partial<Foe> = {}) =>
    windupPose(foeWorld([{ kind: boss, radius: 40, ...foe }], warnings), 0)

  test('raise the first pose for a cone and the second for a line', () => {
    expect(poseFor([{ kind: boss, shape: 'cone' }])).toBe('a')
    expect(poseFor([{ kind: boss, shape: 'line' }])).toBe('b')
    expect(body({ kind: boss }, [{ kind: boss, shape: 'cone', progress: 0.2 }]).frame).toBe(0)
    expect(body({ kind: boss }, [{ kind: boss, shape: 'cone', progress: 0.8 }]).frame).toBe(1)
    expect(body({ kind: boss }, [{ kind: boss, shape: 'line', progress: 0.2 }]).frame).toBe(2)
    expect(body({ kind: boss }, [{ kind: boss, shape: 'line', progress: 0.8 }]).frame).toBe(3)
    expect(body({ kind: 'hanBangTruongLao' }, [{ kind: 'hanBangTruongLao', shape: 'line' }]).frame).toBe(8)
  })

  test('take a circle within twenty su of the body as the first pose', () => {
    expect(poseFor([{ kind: boss, x: 60 }])).toBe('a')
    expect(poseFor([{ kind: boss, x: 61 }])).toBe('b')
    expect(poseFor([{ kind: boss, shape: 'ring' }])).toBe('b')
  })

  test('follow the warning closest to striking', () => {
    const warnings = [{ kind: boss, shape: 'line', progress: 0.1 }, { kind: boss, shape: 'cone', progress: 0.7 }] as const

    expect(poseFor(warnings)).toBe('a')
  })

  test('ignore the warnings of others', () => {
    expect(poseFor([{ kind: boss, element: 'thuy', shape: 'cone' }])).toBe('b')
    expect(poseFor([{ kind: 'enemy:cuocPhi', shape: 'cone' }])).toBe('b')
  })

  test('hold the pose on the tick the warning strikes and leaves', () => {
    const world = foeWorld([{ kind: boss, radius: 40 }], [{ kind: boss, shape: 'cone', progress: 0.9 }])
    expect(foeBodies(world)[0]!.frame).toBe(1)

    world.telegraphs.count = 0

    expect(foeBodies(world)[0]!.frame).toBe(1)
  })
})

describe('foe art still loading', () => {
  test('draws a bandit of the same height and scarf, windup included', () => {
    const stand = { kind: 'enemy:thietGiac', element: 'thuy', flags: 0, radius: 40 } as const
    const [art, mask] = foeSprites(foeWorld([stand]), ONLY_COMMON)
    const [winding] = foeSprites(foeWorld([{ ...stand, flags: windup }]), ONLY_COMMON)

    expect(art).toMatchObject({ key: 'stage/foes.png', frame: 0 })
    expect(art!.options.scale! * 134).toBeCloseTo(foeArt('enemy:thietGiac', 'thuy').heightSu)
    expect(mask!.options.tint).toBe(tintOf(SCARF_COLORS.thuy))
    expect(winding!.key).toBe('foes/thoPhi-windup.webp')
    expect(winding!.options.scale! * FRAMES.thoPhi.standingHeight).toBeCloseTo(foeArt('enemy:thietGiac', 'thuy').heightSu)
  })

  test('holds an older figure in its own standing run cell while its windup loads', () => {
    const boss = { kind: 'traiChuHacLam', flags: windup, movedX: 5 } as const
    const [art, mask] = foeSprites(foeWorld([boss]), ONLY_COMMON)

    expect(art).toMatchObject({ key: 'stage/foes.png', frame: 3 * 6 })
    expect(mask).toMatchObject({ key: 'stage/accents.png', frame: 3 * 6 })
    expect(art!.options.scale! * 135).toBeCloseTo(foeArt('traiChuHacLam', 'kim').heightSu)
  })

  test('draws every foe from sheets of the common group', () => {
    const common = new Set(filesOf('common'))
    const foes = [...ALL_ENEMIES, ...ALL_BOSSES].flatMap(({ id }) => ELEMENTS.flatMap((element) =>
      [0, windup, recentlyHit].map((flags) => ({ kind: id, element, flags, movedX: 5 }))))
    const drawn = foes.flatMap((foe) => foeSprites(foeWorld([foe]), ONLY_COMMON).map(({ key }) => key))

    expect([...new Set(drawn.filter((file) => !common.has(file)))]).toEqual([])
  })
})

import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, test } from 'vitest'
import { useHeroFrames } from '../../src/art/figures/heroArt.ts'
import type { WorldSnapshot } from '../../src/contracts/snapshot.ts'
import { registerZone34Content } from '../../src/sim/index.ts'
import { createArena, ofType } from '../unit/zone12.harness.ts'
import { foeBodies, foeWorld, type Sprite } from './foeStage.ts'

const TWINS = 'songDaoHuynhDe'
const STAGE_ROWS = new Map([[4, 'songSu0'], [5, 'songSu1']])

beforeAll(() => {
  useHeroFrames('huyenLoi', JSON.parse(readFileSync('public/assets/art/hero/frames.json', 'utf8')))
})

const figureOf = ({ key, frame }: Sprite) =>
  key === 'stage/more.png' ? STAGE_ROWS.get(Math.floor(Number(frame) / 6)) : /foes\/(\w+)-windup/.exec(key)?.[1]

const drawnAt = (world: Readonly<WorldSnapshot>, x: number) => foeBodies(world).find((sprite) => sprite.x === x)!

describe('the twin bosses', () => {
  test('each keep their own figure across the phase change', () => {
    const arena = createArena({ wave: 15, morphology: 'boss', register: registerZone34Content })
    const uids = [arena.spawn(TWINS, 200, -80), arena.spawn(TWINS, 200, 80)]
    const figures = () => uids.map((uid) => figureOf(drawnAt(arena.sim.snapshot, arena.xOf(uid))))
    arena.run(1)
    expect(figures()).toEqual(['songSu0', 'songSu1'])

    const { enemies } = arena.rt
    for (const uid of uids) {
      const slot = arena.slotOf(uid)
      enemies.hp[slot] = enemies.maxHp[slot]! * 0.45
      enemies.buffer.hpRatio[slot] = 0.45
    }
    const changes = ofType(arena.run(1), 'bossPhaseChanged')

    expect(changes.map(({ phaseIndex }) => phaseIndex)).toEqual([1, 1])
    expect(figures()).toEqual(['songSu0', 'songSu1'])
    arena.seconds(1.5)
    expect(figures()).toEqual(['songSu0', 'songSu1'])
  })

  test.each([
    ['line', 'cone', [2, 1]],
    ['cone', 'line', [0, 3]],
  ] as const)('each show the pose of their own warning when a %s and a %s wind up at once', (metal, water, frames) => {
    const world = foeWorld(
      [{ kind: TWINS, element: 'kim', x: 0, radius: 34 }, { kind: TWINS, element: 'thuy', x: 300, radius: 34 }],
      [
        { kind: TWINS, element: 'kim', shape: metal, x: 0, progress: 0.2 },
        { kind: TWINS, element: 'thuy', shape: water, x: 300, progress: 0.8 },
      ],
    )

    const drawn = [drawnAt(world, 0), drawnAt(world, 300)]

    expect(drawn.map(figureOf)).toEqual(['songSu0', 'songSu1'])
    expect(drawn.map(({ frame }) => frame)).toEqual([...frames])
  })
})

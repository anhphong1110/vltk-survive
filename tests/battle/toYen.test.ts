import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, test } from 'vitest'
import { filesOf } from '../../src/art/artGroups.ts'
import { paintHero, type HeroCell, type Pose } from '../../src/art/figures/hero.ts'
import { heroArt, useHeroFrames } from '../../src/art/figures/heroArt.ts'
import type { Dir } from '../../src/art/figures/motion.ts'
import type { Motion } from '../../src/art/figures/types.ts'
import { recordLayers, type Drawn } from './recorder.ts'
import { webpSize } from './webpSize.ts'

const ART = 'public/assets/art'
const FRAMES = JSON.parse(readFileSync(`${ART}/heroes/toYen/frames.json`, 'utf8')) as Record<string, HeroCell>
const EIGHT = [0, 1, 2, 3, 4, 5, 6, 7] as const
const FEET = { x: 300, y: 200 }

beforeAll(() => useHeroFrames('lietHoa', FRAMES))

const pose = (aim: Dir, motion: Motion, index: number, step: Dir | null = null): Pose =>
  ({ aim, step, motion, seconds: index / (motion === 'cast' ? 15 : motion === 'idle' ? 5 : 14), tier: 0 })

const runningPoses = EIGHT.flatMap((aim) =>
  EIGHT.flatMap((step) => EIGHT.flatMap((index) => [pose(aim, 'run', index, step), pose(aim, 'runCast', index, step)])))

const standingPoses = EIGHT.flatMap((aim) =>
  (['idle', 'cast', 'dash'] as const).map((motion) => pose(aim, motion, 0)))

const POSES = [...runningPoses, ...standingPoses]

const baseKey = (key: string) => key.split('@')[0]!

const rectOf = (key: string) => {
  const [base, step] = key.split('@')
  const cell = FRAMES[base!]!
  return step === undefined ? cell : cell.steps![Number(step)]!
}

const paint = (shown: Pose) => {
  const recorded = recordLayers()
  paintHero(recorded.layers.figures, heroArt('lietHoa'), shown, FEET)
  return recorded.drawn('figures').filter((item): item is Extract<Drawn, { kind: 'sprite' }> => item.kind === 'sprite')
}

describe('Tô Yến', () => {
  test('has her body, legs and weapon for every aim, step and frame', () => {
    for (const shown of runningPoses) {
      const { aim, step, motion, seconds } = shown
      const index = Math.round(seconds * 14)
      expect(paint(shown).map(({ frame }) => frame).sort()).toEqual(
        [`lower/${aim}/${step}/${index}`, `upper/${aim}/${motion}/${index}@${step}`, `weapon/${aim}/${motion}/${index}`])
    }
    for (const shown of standingPoses) expect(paint(shown)).toHaveLength(3)
  })

  test('hangs the three parts from one hip', () => {
    for (const shown of POSES) {
      for (const { frame, x, y, options } of paint(shown)) {
        const rect = rectOf(String(frame))
        const scale = options.scale!
        const hipX = x - options.originX! * rect.w * scale + rect.hip.x * scale
        const hipY = y - options.originY! * rect.h * scale + rect.hip.y * scale

        expect(scale).toBe(0.5)
        expect(Math.abs(hipX - FEET.x), String(frame)).toBeLessThanOrEqual(0.5)
        expect(Math.abs(hipY - (FEET.y - 55.5)), String(frame)).toBeLessThanOrEqual(0.5)
      }
    }
  })

  test('draws the parts in their packed order, none flipped', () => {
    for (const shown of POSES) {
      const painted = paint(shown)
      const order = painted.map(({ frame }) => FRAMES[baseKey(String(frame))]!.order!)

      expect(order).toEqual([...order].sort((a, b) => a - b))
      expect(painted.filter(({ options }) => options.flip)).toEqual([])
    }
  })

  test('thrusts the blade towards each of the eight aims', () => {
    for (const aim of EIGHT) {
      const tip = heroArt('lietHoa').tip(pose(aim, 'cast', 1), FEET)
      const along = (tip.x - FEET.x) * Math.cos((aim * Math.PI) / 4) + (tip.y - (FEET.y - 55.5)) * Math.sin((aim * Math.PI) / 4)

      expect(along, `aim ${aim}`).toBeGreaterThan(5)
    }
  })

  test('unpacks into at most 90 MB', () => {
    const sheets = filesOf('sect:lietHoa').filter((file) => file.startsWith('heroes/') && file.endsWith('.webp'))
    const sizes = sheets.map((file) => webpSize(`${ART}/${file}`))

    expect(sheets.length).toBeGreaterThan(0)
    expect(Math.max(...sizes.flatMap(({ width, height }) => [width, height]))).toBeLessThanOrEqual(4096)
    expect(sizes.reduce((bytes, { width, height }) => bytes + width * height * 4, 0)).toBeLessThanOrEqual(90e6)
    expect(new Set(Object.values(FRAMES).map(({ sheet }) => sheet))).toEqual(new Set(sheets))
  })
})

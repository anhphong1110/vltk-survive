import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, test, vi } from 'vitest'
import { useHeroFrames } from '../../src/art/figures/heroArt.ts'
import { createShake, type ShakeOffset } from '../../src/battle/geometry/shake.ts'
import { createPhaserBattleRenderer } from '../../src/battle/phaserBattleRenderer.ts'
import type { SimEvent } from '../../src/contracts/simEvents.ts'
import type { SkillId } from '../../src/contracts/skills.ts'
import { createWorldSnapshot, type WorldSnapshot } from '../../src/contracts/snapshot.ts'
import type { MotionSettings } from '../../src/shell/battleRenderer.ts'
import { bareBuild } from './bareBuild.ts'
import { recordLayers } from './recorder.ts'

const host = vi.hoisted(() => ({ layers: null as unknown, shake: { x: 0, y: 0 } }))

vi.mock('../../src/battle/phaser/host.ts', () => ({
  createPhaserHost: () => ({
    get layers() {
      return host.layers
    },
    drawCalls: 0,
    visibleImages: 0,
    art: { has: () => false },
    step(_nowMs: number, shake: ShakeOffset) {
      host.shake = { ...shake }
    },
    dispose() {},
  }),
}))

beforeAll(() => {
  useHeroFrames('huyenLoi', JSON.parse(readFileSync('public/assets/art/hero/frames.json', 'utf8')))
})

const hit = (amount = 20): SimEvent => ({ type: 'heroDamaged', amount, absorbedByShield: 0, sourceUid: 1, source: 'normal' })
const strike = (skillId: SkillId = 'thienTeTanLoi'): SimEvent => ({ type: 'skillStrikeLanded', skillId, x: 0, z: 0, radiusScale: 1 })
const bossTurns: SimEvent = { type: 'bossPhaseChanged', enemyUid: 1, bossId: 'traiChuHacLam', phaseIndex: 1, element: 'moc' }

const reach = ({ x, y }: ShakeOffset) => Math.hypot(x, y)
const reachAt = (shake: ReturnType<typeof createShake>, nowMs: number) => reach(shake.offset(nowMs, { x: 0, y: 0 }))
const shaken = (...blows: [SimEvent, number][]) => {
  const shake = createShake()
  for (const [event, nowMs] of blows) shake.add(event, nowMs)
  return shake
}

describe('screen shake', () => {
  test.each<[string, SimEvent, number, number]>([
    ['a blow on the hero', hit(), 140, 9],
    ['a boss changing phase', bossTurns, 260, 8],
    ...(['thienTeTanLoi', 'nguLoiOanhDinh', 'lietDiaChan', 'loiTruongTran', 'phuongHoangNietBan', 'viemBocTram'] as const).map(
      (skillId): [string, SimEvent, number, number] => [`${skillId} landing`, strike(skillId), 110, 3],
    ),
  ])('%s shakes and dies away', (_, event, durationMs, strength) => {
    const shake = shaken([event, 1000])

    expect(reachAt(shake, 999)).toBe(0)
    for (const elapsed of [0, durationMs / 2, durationMs - 1]) {
      expect(reachAt(shake, 1000 + elapsed)).toBeCloseTo(strength * (1 - elapsed / durationMs))
    }
    expect(reachAt(shake, 1000 + durationMs)).toBe(0)
    expect(reachAt(shake, 5000)).toBe(0)
  })

  test('jitters rather than leaning one way', () => {
    const shake = shaken([hit(), 0])
    const offsets = Array.from({ length: 40 }, () => shake.offset(0, { x: 0, y: 0 }))

    expect(offsets.some(({ x }) => x > 0) && offsets.some(({ x }) => x < 0)).toBe(true)
    expect(offsets.some(({ y }) => y > 0) && offsets.some(({ y }) => y < 0)).toBe(true)
  })

  test('stays still before any blow', () => {
    expect(createShake().offset(0, { x: 4, y: 4 })).toEqual({ x: 0, y: 0 })
  })

  test.each([
    ['a blow the shield took whole', hit(0)],
    ['a light skill', strike('loiTrong')],
    ['a kill', { type: 'enemyKilled', enemyUid: 1, kindId: 'enemy:cuocPhi', elite: true, x: 0, z: 0 } as SimEvent],
  ])('ignores %s', (_, event) => {
    expect(reachAt(shaken([event, 0]), 0)).toBe(0)
  })

  test('does not add ten blows together', () => {
    const shake = shaken(...Array.from({ length: 10 }, (): [SimEvent, number] => [hit(), 0]))

    for (let sample = 0; sample < 50; sample++) expect(reachAt(shake, 0)).toBeLessThanOrEqual(9 + 1e-9)
  })

  test('does not let a weak shake cut a strong one short', () => {
    const shake = shaken([hit(), 0], [strike(), 10])

    expect(reachAt(shake, 125)).toBeCloseTo(9 * (1 - 125 / 140))
  })

  test('lets a strong shake replace a weak one', () => {
    const shake = shaken([strike(), 0], [hit(), 10])

    expect(reachAt(shake, 10)).toBeCloseTo(9)
  })

  test('lets a weak blow take over once the strong shake has faded below it', () => {
    const shake = shaken([hit(), 0], [strike(), 130])

    expect(reachAt(shake, 130)).toBeCloseTo(3)
    expect(reachAt(shake, 200)).toBeGreaterThan(0)
  })
})

describe('the shaking battle view', () => {
  const battle = (settings: Partial<MotionSettings> = {}) => {
    const renderer = createPhaserBattleRenderer({} as HTMLCanvasElement)
    renderer.applyMotionSettings({ graphicsQuality: 'high', screenShake: true, ...settings })
    renderer.camera.resize(1280, 720)
    const world = createWorldSnapshot()
    const render = (nowMs: number, shown: WorldSnapshot = world) => {
      host.layers = recordLayers().layers
      renderer.render({ world: shown, interpolation: 1 }, nowMs)
      return reach(host.shake)
    }
    const strikeHero = (nowMs: number) =>
      renderer.showEvent(hit(), world, bareBuild(), nowMs, 'medium')
    return { renderer, render, strikeHero }
  }

  test('shakes what is drawn while the pointer still aims at the same ground', () => {
    const { renderer, render, strikeHero } = battle()
    render(0)
    const aimed = renderer.camera.screenToGround(0.4, -0.3, { x: 0, z: 0 })
    strikeHero(16)

    expect(render(16)).toBeGreaterThan(0)
    expect(renderer.camera.screenToGround(0.4, -0.3, { x: 0, z: 0 })).toEqual(aimed)
  })

  test('dies away on the frame clock while the battle clock stands still', () => {
    const { render, strikeHero } = battle()
    render(0)
    strikeHero(16)
    render(16)

    expect(render(200)).toBe(0)
  })

  test.each([{ screenShake: false }, { reducedMotion: true }])('stays still with %o', (settings) => {
    const { render, strikeHero } = battle(settings)
    render(0)
    strikeHero(16)

    expect(render(16)).toBe(0)
  })

  test('starts the next battle still', () => {
    const { render, strikeHero } = battle()
    render(0)
    strikeHero(16)
    render(16)

    expect(render(32, createWorldSnapshot())).toBe(0)
  })
})

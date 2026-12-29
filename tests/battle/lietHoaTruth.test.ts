import { describe, expect, test, vi } from 'vitest'
import { ARENA_BOUNDS, FIXED_DT_SECONDS } from '../../src/contracts/constants.ts'
import type { SimInput } from '../../src/contracts/index.ts'
import type { ActiveSkillId, SkillVariantId } from '../../src/contracts/skills.ts'
import { toStage } from '../../src/shell/groundProjection.ts'
import { seconds } from '../unit/legendary.harness.ts'
import { bareBuild } from './bareBuild.ts'
import { activeStage, castTickOf, learned, stage, type Foe, type Frame } from './huyenLoiStage.ts'
import { clipRadii, clipsIn, phaseOf, radiusOf, spritesIn, type Scene } from './lietHoaStage.ts'

const stepThrough = <T>(scene: Scene, ticks: number, read: (frame: Frame) => T, input?: Partial<SimInput>) =>
  Array.from({ length: ticks }, () => {
    const [frame] = scene.run(1, input)
    return { frame: frame!, seen: read(frame!) }
  })

const LOTUS_FOES: readonly Foe[] = [{ dx: 80, dz: 0, boss: true }, { dx: -40, dz: 70 }, { dx: 0, dz: -105 }]
const EDGE_FOES: readonly Foe[] = [{ dx: 0, dz: 90, boss: true }, { dx: 60, dz: -50 }, { dx: 0, dz: -105 }]
const ECHO_RING_FOE: Foe = { dx: 0, dz: 155 }

const LOTUS_CASES = ([null, 'cuuDuongLienHoa-a', 'cuuDuongLienHoa-b'] as const).flatMap((path) =>
  ([
    ['1× speed', {}],
    ['2× speed', { speed: 2 }],
    ['with echo', { echo: true }],
    ['at the arena edge', { edge: true }],
  ] as readonly (readonly [string, { speed?: number; echo?: boolean; edge?: boolean }])[])
    .map(([label, setup]) => [path, label, setup] as const))

function lotusStage(path: SkillVariantId | null, { echo, edge }: { echo: boolean; edge: boolean }): Scene {
  const scene = stage(bareBuild({
    activeSkills: [learned('cuuDuongLienHoa', path)],
    buffSkills: echo ? [{ skillId: 'duongViemHoTam', level: 1 }] : [],
    gear: { legendaryEffectIds: echo ? ['ngocBoiSongNgu'] : [], weaponElement: null },
  }), edge ? EDGE_FOES : echo ? [...LOTUS_FOES, ECHO_RING_FOE] : LOTUS_FOES)
  if (!edge) return scene
  const { rt } = scene.arena
  const shift = ARENA_BOUNDS.minX - rt.snapshot.hero.x
  rt.snapshot.hero.x += shift
  for (const { slot } of scene.enemies) rt.enemies.buffer.x[slot]! += shift
  return scene
}

function contactBlasts(scene: Scene) {
  const { rt } = scene.arena
  const blasts: { x: number; z: number; radius: number }[] = []
  const strike = rt.strikeCircle.bind(rt)
  vi.spyOn(rt, 'strikeCircle').mockImplementation((x, z, radius, source) => {
    if (source.once) blasts.push({ x, z, radius })
    return strike(x, z, radius, source)
  })
  return blasts
}

const hitsBy = (frame: Frame, skillId: ActiveSkillId) =>
  frame.events.flatMap((event) => (event.type === 'enemyDamaged' && event.skillId === skillId ? [event] : []))

const sinceCast = (frames: readonly Frame[], picked: (frame: Frame) => boolean) =>
  frames.filter(picked).map(({ tick }) => tick - castTickOf(frames))

const strikesAt = (scene: Scene, radius: number) => {
  const struck = vi.spyOn(scene.arena.rt, 'strikeCircle')
  return () => struck.mock.calls.filter(([, , reach]) => Math.abs(reach - radius) < 0.01).length
}

describe('the fire drawing follows the simulation', () => {
  test('Cửu Dương pulses its guard only when the hero gains shield', () => {
    const scene = activeStage('cuuDuongLienHoa', 'cuuDuongLienHoa-b', [{ dx: 65, dz: 0, boss: true }])
    const steps = stepThrough(scene, seconds(4.5), () => scene.arena.sim.snapshot.hero.shield)
    const full = steps.findIndex(({ seen }) => seen >= scene.arena.sim.snapshot.hero.maxHp * 0.12 - 0.01)
    const open = steps.slice(0, full + 1)
    const gained = open.filter(({ seen }, index) => seen > (open[index - 1]?.seen ?? 0))
    const pulsed = open.filter(({ frame }) => clipsIn([frame], 'fire/ring').some((clip) =>
      Math.round(radiusOf('fire/ring', clip)) === 42))

    expect(gained.length).toBeGreaterThan(3)
    expect(pulsed.map(({ frame }) => frame.tick)).toEqual(gained.map(({ frame }) => frame.tick))
  })

  test.each(LOTUS_CASES)(
    'Cửu Dương draws a burst per contact and a pulse per guarded slash, cast after cast (%s, %s)',
    (path, _, { speed = 1, echo = false, edge = false }) => {
      const scene = lotusStage(path, { echo, edge })
      const { rt } = scene.arena
      rt.stats = { ...rt.stats, attackSpeedMultiplier: speed }
      const bosses = scene.enemies.slice(0, 1).map(({ slot }) =>
        ({ x: rt.enemies.buffer.x[slot]!, z: rt.enemies.buffer.z[slot]! }))
      const blasts = contactBlasts(scene)
      const steps = stepThrough(scene, seconds(14), () => blasts.splice(0), { buffSlot0: echo })
      const contacts = steps.map(({ seen }) => seen)
      const guards = contacts.map((tick) => Number(path === 'cuuDuongLienHoa-b' &&
        tick.some((blast) => bosses.some(({ x, z }) => blast.x === x && blast.z === z))))
      const radii = new Set(contacts.flat().map(({ radius }) => Math.round(radius)))
      const drawn = steps.map(({ frame }) => (['fire/burst', 'fire/blast'] as const).flatMap((sheet) =>
        clipsIn([frame], sheet).map((clip) => [clip.at.x, radiusOf(sheet, clip)].map(Math.round))))
      const pulses = steps.map(({ frame }) =>
        clipRadii([frame], 'fire/ring').filter((radius) => radius === 42).length)
      const casts = steps.filter(({ frame }) => phaseOf(frame, 'cuuDuongLienHoa', 'active'))

      expect(casts.length).toBeGreaterThanOrEqual(2)
      expect(contacts.flat().length).toBeGreaterThan(20)
      expect(guards.some(Boolean)).toBe(path === 'cuuDuongLienHoa-b')
      expect([...radii].sort()).toEqual(echo ? [45, 68] : [45])
      expect(drawn.map((tick) => tick.sort())).toEqual(contacts.map((tick) =>
        tick.map(({ x, z, radius }) => [toStage(x, z).x, radius].map(Math.round)).sort()))
      expect(pulses).toEqual(guards)
    },
  )

  test.each([
    ['dies to the first explosion beyond the cut', 140, 1, 1],
    ['dies to the first explosion within the cut', 100, 1, 1],
    ['survives the explosion and dies to the cut', 100, 1.5, 2],
  ] as const)('Viêm Bộc explodes only where the sim did: a second foe %s', (_, dx, cuts, blasts) => {
    const scene = activeStage('viemBocTram', 'viemBocTram-a', [{ dx: 50, dz: 0, hp: 1 }])
    const probe = activeStage('viemBocTram', 'viemBocTram-a', [{ dx: 50, dz: 0 }])
    const cutDamage = hitsBy(probe.runUntil((frame) => hitsBy(frame, 'viemBocTram').length > 0).at(-1)!,
      'viemBocTram')[0]!.amount
    const hero = scene.arena.sim.snapshot.hero
    const second = scene.arena.spawn(hero.x + dx, hero.z)
    scene.arena.rt.enemies.hp[second.slot] = cuts === 1 ? 1 : cutDamage * cuts
    const exploded = strikesAt(scene, 90)
    const frames = stepThrough(scene, seconds(0.6), () => undefined).map(({ frame }) => frame)

    expect(exploded()).toBe(blasts)
    expect(clipsIn(frames, 'fire/blast')).toHaveLength(blasts)
  })

  test.each([1, 1.4, 1.5, 2])('Hỏa Liên sweeps again when the second hit lands at %s× attack speed', (speed) => {
    const scene = activeStage('hoaLienTram', 'hoaLienTram-a', [])
    const { rt } = scene.arena
    rt.stats = { ...rt.stats, attackSpeedMultiplier: speed }
    const hero = scene.arena.sim.snapshot.hero
    const foe = scene.arena.spawn(hero.x + 60, hero.z, 'enemy:fixtureCaster')
    const frames = stepThrough(scene, seconds(0.7), () => undefined).map(({ frame }) => frame)
    const [first, second] = sinceCast(frames, (frame) => hitsBy(frame, 'hoaLienTram').length > 0)
    const sweeps = clipsIn(frames, 'fire/hoaLienTram').map(({ delay = 0 }) => delay / FIXED_DT_SECONDS)
    const stacks = rt.enemies.status.scorchStacks[foe.slot]

    expect(first).toBe(0)
    expect(Math.abs(sweeps[1]! - second!)).toBeLessThanOrEqual(2)
    expect(stacks).toBe(2)
    expect(scene.context.memory.burnStacks.get(foe.uid)?.stacks).toBe(stacks)
  })

  test('Chu Tước marks a seal hit once, as wide as the sim strikes with a radius bonus', () => {
    const scene = activeStage('chuTuocAn', null, [{ dx: 70, dz: 0 }])
    ;(scene.arena.rt.loadout as { radiusPct: number }).radiusPct = 0.35
    const struck = vi.spyOn(scene.arena.rt, 'strikeCircle')
    const frames = scene.runUntil(({ events }) => events.some(({ type }) => type === 'skillStrikeLanded'))
    const hit = frames.at(-1)!
    const bursts = (['fire/burst', 'fire/blast'] as const).flatMap((sheet) =>
      clipsIn([hit], sheet).map((clip) => radiusOf(sheet, clip)))

    expect(struck.mock.calls.at(-1)![2]).toBeCloseTo(64.8)
    expect(frames.some((frame) => phaseOf(frame, 'chuTuocAn', 'active'))).toBe(true)
    expect(frames.slice(0, -1).flatMap(({ areaCues }) => areaCues)).toEqual([])
    expect(hit.areaCues.map(Math.round)).toEqual([65])
    expect(Math.round(scene.context.memory.lastImpactRadius)).toBe(65)
    expect(bursts.map(Math.round)).toEqual([65])
  })

  test.each([1.2, 1.4, 2.4])(
    'Hỏa Vũ a keeps the shared ring lit when recast on a resting foe at %s× attack speed',
    (speed) => {
      const scene = activeStage('hoaVuManThien', 'hoaVuManThien-a', [{ dx: 80, dz: 0, boss: true }])
      const { rt } = scene.arena
      rt.stats = { ...rt.stats, attackSpeedMultiplier: speed }
      const steps = stepThrough(scene, seconds(8), () => {
        const { fields } = scene.arena.sim.snapshot
        const uids = Array.from(fields.uid.slice(0, fields.count))
        return { fields: uids.length, patches: uids.filter((uid) => !scene.context.memory.rainZones.has(uid)).length }
      })
      const shared = steps.filter(({ seen }) => seen.fields > 1)
      const alphas = (frame: Frame, sheet: 'fire/ring' | 'fire/scorch') =>
        spritesIn(frame, sheet).map(({ options }) => options.alpha!)

      expect(shared.length).toBeGreaterThan(20)
      for (const { frame, seen } of shared) {
        expect(alphas(frame, 'fire/ring'), `ring at tick ${frame.tick}`).toHaveLength(1)
        expect(alphas(frame, 'fire/ring')[0], `ring at tick ${frame.tick}`).toBeGreaterThanOrEqual(0.68)
        expect(alphas(frame, 'fire/scorch'), `scorch at tick ${frame.tick}`).toHaveLength(Math.min(1, seen.patches))
      }
    },
  )

  test.each([null, 'hoaVuManThien-a', 'hoaVuManThien-b'] as const)(
    'Hỏa Vũ lands one meteor on every damage tick (%s)',
    (path: SkillVariantId | null) => {
      const scene = activeStage('hoaVuManThien', path, [{ dx: 80, dz: 0, boss: true }])
      const opening = scene.runUntil((frame) => phaseOf(frame, 'hoaVuManThien', 'active') !== undefined)
      const zone = scene.arena.sim.snapshot.fields.uid[0]
      const rest = stepThrough(scene, seconds(4), () => {
        const { fields } = scene.arena.sim.snapshot
        return fields.uid.slice(0, fields.count).includes(zone!)
      })
      const frames = [opening.at(-1)!, ...rest.map(({ frame }) => frame)]
      const rained = frames.slice(0, rest.findIndex(({ seen }) => !seen) + 1)
      const damaged = sinceCast(rained, (frame) => hitsBy(frame, 'hoaVuManThien').length > 0)
      const landed = sinceCast(frames, (frame) => clipsIn([frame], 'fire/burst')
        .some((clip) => Math.round(radiusOf('fire/burst', clip)) === 22))

      expect(damaged.length).toBeGreaterThanOrEqual(10)
      expect(landed).toEqual(damaged)
    },
  )

  test.each([1.2, 1.4, 2.4])(
    'Hỏa Vũ a rains its meteors on every recast over its own ground fire at %s× attack speed',
    (speed) => {
      const scene = activeStage('hoaVuManThien', 'hoaVuManThien-a', [{ dx: 80, dz: 0, boss: true }])
      const { rt } = scene.arena
      rt.stats = { ...rt.stats, attackSpeedMultiplier: speed }
      const frames = stepThrough(scene, seconds(12), () => undefined).map(({ frame }) => frame)
      const hits = frames.map((frame) => hitsBy(frame, 'hoaVuManThien'))
      const patchSized = Math.max(...hits.flat().map(({ amount }) => amount)) * 0.8
      const damaged = hits.map((tick) => tick.filter(({ amount }) => amount > patchSized).length)
      const landed = frames.map((frame) => clipRadii([frame], 'fire/burst').filter((radius) => radius === 22).length)

      expect(frames.filter((frame) => phaseOf(frame, 'hoaVuManThien', 'active')).length).toBeGreaterThanOrEqual(3)
      expect(landed).toEqual(damaged)
    },
  )
})

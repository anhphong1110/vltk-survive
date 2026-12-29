import { describe, expect, test, vi } from 'vitest'
import { FIXED_DT_SECONDS } from '../../src/contracts/constants.ts'
import type { ActiveSkillId, SkillVariantId } from '../../src/contracts/skills.ts'
import { seconds } from '../unit/legendary.harness.ts'
import { activeStage, castTickOf, type Frame } from './huyenLoiStage.ts'
import { clipsIn, phaseOf, radiusOf, type Scene } from './lietHoaStage.ts'

const stepThrough = <T>(scene: Scene, ticks: number, read: (frame: Frame) => T) =>
  Array.from({ length: ticks }, () => {
    const [frame] = scene.run(1)
    return { frame: frame!, seen: read(frame!) }
  })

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

  test.each([null, 'cuuDuongLienHoa-a', 'cuuDuongLienHoa-b'] as const)(
    'Cửu Dương bursts once on every foe a slash reaches and never for trail or spark hits (%s)',
    (path) => {
      const scene = activeStage('cuuDuongLienHoa', path,
        [{ dx: 80, dz: 0, boss: true }, { dx: -40, dz: 70 }, { dx: 0, dz: -105 }])
      const steps = stepThrough(scene, seconds(5.5), () => {
        const { projectiles } = scene.arena.sim.snapshot
        return projectiles.passive.slice(0, projectiles.count).includes(1)
      })
      const frames = steps.map(({ frame }) => frame)
      const hits = frames.map((frame) => hitsBy(frame, 'cuuDuongLienHoa'))
      const slashSized = Math.max(...hits.flat().map(({ amount }) => amount)) / 2
      const slashed = hits.map((tickHits, index) => !steps[index]!.seen ? 0 :
        new Set(tickHits.filter(({ amount }) => amount > slashSized).map(({ enemyUid }) => enemyUid)).size)

      expect(slashed.filter((count) => count > 0).length).toBeGreaterThan(5)
      expect(frames.map((frame) => clipsIn([frame], 'fire/burst').length)).toEqual(slashed)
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

  test('Chu Tước bursts as wide as the seal strikes with a radius bonus', () => {
    const scene = activeStage('chuTuocAn', null, [{ dx: 70, dz: 0 }])
    ;(scene.arena.rt.loadout as { radiusPct: number }).radiusPct = 0.35
    const struck = vi.spyOn(scene.arena.rt, 'strikeCircle')
    const frames = scene.runUntil(({ clips }) => clips.some(({ book }) => book.key === 'fire/burst.webp' ||
      book.key === 'fire/blast.webp'))
    const bursts = (['fire/burst', 'fire/blast'] as const).flatMap((sheet) =>
      clipsIn([frames.at(-1)!], sheet).map((clip) => radiusOf(sheet, clip)))

    expect(struck.mock.calls.at(-1)![2]).toBeCloseTo(64.8)
    expect(bursts.map(Math.round)).toContain(65)
  })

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
})

import { describe, expect, test } from 'vitest'
import { heroArt } from '../../src/art/figures/heroArt.ts'
import { frame } from '../../src/art/figures/motion.ts'
import { createHeroAnimator as createStrideAnimator } from '../../src/battle/draw/heroAnimator.ts'
import { createWorldSnapshot, type HeroSnapshot } from '../../src/contracts/snapshot.ts'

const degrees = (angle: number) => (angle * Math.PI) / 180

const hero = (changes: Partial<HeroSnapshot> = {}): HeroSnapshot => ({ ...createWorldSnapshot().hero, ...changes })
const moving = (changes: Partial<HeroSnapshot> = {}) => hero({ x: 3, previousX: 0, ...changes })
const cooldowns = (first: number) => Float32Array.of(first, 0, 0, 0, 0)
const STRIDE_SU = heroArt('huyenLoi').strideSuPerCycle
const BASE_SPEED = 240

const createHeroAnimator = () => {
  const animator = createStrideAnimator()
  return {
    update: (shown: HeroSnapshot, nowMs: number, strideSu = STRIDE_SU) => animator.update(shown, nowMs, strideSu),
  }
}

const runFor = (speed: number, updates: number, stepMs = 1000 / 60, strideSu = STRIDE_SU) => {
  const animator = createHeroAnimator()
  const distance = (speed * stepMs) / 1000
  return Array.from({ length: updates + 1 }, (_, index) =>
    animator.update(hero({ x: index * distance, previousX: (index - 1) * distance }), index * stepMs, strideSu))
}

const runFrame = (speed: number, updates: number, stepMs?: number) =>
  runFor(speed, updates, stepMs).at(-1)!.seconds * 14

describe('hero run phase', () => {
  test('doubles when the hero runs twice as fast, inside the limits', () => {
    expect(runFrame(360, 30)).toBeCloseTo(2 * runFrame(180, 30))
    expect(runFrame(180, 30)).toBeGreaterThan(0)
  })

  test('keeps the frame rate between 0.6 and 1.6 times the run rate', () => {
    expect(runFrame(2000, 60)).toBeCloseTo(1.6 * 14)
    expect(runFrame(20, 60)).toBeCloseTo(0.6 * 14)
  })

  test('gives each hero its own stride', () => {
    expect(heroArt('huyenLoi').strideSuPerCycle).toBe(137)
    expect(heroArt('lietHoa').strideSuPerCycle).toBe(211)
  })

  test.each(['huyenLoi', 'lietHoa'] as const)('returns to the first frame after one %s stride at base speed', (sect) => {
    const strideSu = heroArt(sect).strideSuPerCycle
    const poses = runFor(BASE_SPEED, 8, (strideSu / 8 / BASE_SPEED) * 1000, strideSu)
    const frames = poses.map(({ seconds }) => frame('run', seconds))

    expect(frames).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 0])
  })

  test('starts the next run from the first phase after idling', () => {
    const animator = createHeroAnimator()
    const phaseAt = (x: number, previousX: number, nowMs: number) =>
      animator.update(hero({ x, previousX }), nowMs).seconds * 14
    phaseAt(4, 0, 0)
    expect(phaseAt(44, 40, 200)).toBeGreaterThan(1)
    phaseAt(44, 44, 400)

    expect(phaseAt(48, 44, 400 + 1000 / 60)).toBeCloseTo((4 / STRIDE_SU) * 8)
  })

  test('stands the legs when the arena edge stops the hero', () => {
    const animator = createHeroAnimator()
    animator.update(moving(), 0)

    expect(animator.update(hero({ x: 640, previousX: 640 }), 100)).toMatchObject({ motion: 'idle', step: null })
  })

  test('does not advance between ticks of the battle clock', () => {
    const animator = createHeroAnimator()
    animator.update(hero({ x: 4, previousX: 0 }), 0)
    const ticked = animator.update(hero({ x: 8, previousX: 4 }), 1000 / 60).seconds

    expect(animator.update(hero({ x: 8, previousX: 4 }), 1000 / 60).seconds).toBe(ticked)
  })

  test('counts the ground covered over several ticks between two frames', () => {
    const animator = createHeroAnimator()
    animator.update(hero({ x: 4, previousX: 0 }), 0)

    expect(animator.update(hero({ x: 16, previousX: 12 }), 50).seconds * 14).toBeCloseTo((12 / STRIDE_SU) * 8)
  })
})

describe('hero animator', () => {
  test('runs while moving and idles while standing', () => {
    const animator = createHeroAnimator()

    expect(animator.update(moving(), 0)).toMatchObject({ motion: 'run', aim: 0, step: 0 })
    expect(animator.update(hero(), 16)).toMatchObject({ motion: 'idle', step: null })
  })

  test('casts when a skill cooldown rises and stops once the cast is over', () => {
    const animator = createHeroAnimator()
    animator.update(hero({ skillCooldownSeconds: cooldowns(0) }), 0)

    const cast = animator.update(hero({ skillCooldownSeconds: cooldowns(1.2) }), 100)
    expect(cast).toMatchObject({ motion: 'cast', seconds: 0 })
    expect(animator.update(hero({ skillCooldownSeconds: cooldowns(1.1) }), 200)).toMatchObject({ motion: 'cast', seconds: 0.1 })
    expect(animator.update(hero({ skillCooldownSeconds: cooldowns(0.9) }), 400).motion).toBe('idle')
  })

  test('does not cast for cooldowns already running when first seen', () => {
    expect(createHeroAnimator().update(hero({ skillCooldownSeconds: cooldowns(1) }), 0).motion).toBe('idle')
  })

  test('casts on the run when moving', () => {
    const animator = createHeroAnimator()
    animator.update(moving({ skillCooldownSeconds: cooldowns(0) }), 0)

    expect(animator.update(moving({ skillCooldownSeconds: cooldowns(1) }), 100).motion).toBe('runCast')
  })

  test('forgets a cast when the battle clock restarts', () => {
    const animator = createHeroAnimator()
    animator.update(hero({ skillCooldownSeconds: cooldowns(0) }), 0)
    animator.update(hero({ skillCooldownSeconds: cooldowns(1) }), 90_000)

    expect(animator.update(hero({ skillCooldownSeconds: cooldowns(0) }), 0).motion).toBe('idle')
  })

  test('never replays a cast from the previous battle', () => {
    const animator = createHeroAnimator()
    animator.update(hero({ skillCooldownSeconds: cooldowns(0) }), 0)
    animator.update(hero({ skillCooldownSeconds: cooldowns(1) }), 90_000)
    animator.update(hero({ skillCooldownSeconds: cooldowns(0) }), 0)

    expect(animator.update(hero({ skillCooldownSeconds: cooldowns(0) }), 90_100).motion).toBe('idle')
  })

  test('shows the dash over everything else', () => {
    const animator = createHeroAnimator()
    animator.update(moving({ skillCooldownSeconds: cooldowns(0) }), 0)

    expect(animator.update(moving({ dashing: true, skillCooldownSeconds: cooldowns(1) }), 100).motion).toBe('dash')
  })

  test('keeps the old direction while standing', () => {
    const animator = createHeroAnimator()
    const north = degrees(-90)
    animator.update(hero({ z: -3, facingRadians: north }), 0)

    expect(animator.update(hero({ facingRadians: north }), 500)).toMatchObject({ motion: 'idle', aim: 6 })
  })

  test('picks the direction as it looks on screen, after depth is compressed', () => {
    expect(createHeroAnimator().update(hero({ facingRadians: degrees(30) }), 0).aim).toBe(0)
  })

  test('faces west for both signs of a horizontal facing', () => {
    for (const facingRadians of [Math.PI, -Math.PI]) {
      const animator = createHeroAnimator()
      expect(animator.update(hero({ facingRadians }), 0).aim).toBe(4)
      expect(animator.update(hero({ facingRadians: -facingRadians }), 16).aim).toBe(4)
    }
  })
})

import { describe, expect, test } from 'vitest'
import { createHeroAnimator } from '../../src/battle/draw/heroAnimator.ts'
import { createWorldSnapshot, type HeroSnapshot } from '../../src/contracts/snapshot.ts'

const degrees = (angle: number) => (angle * Math.PI) / 180

const hero = (changes: Partial<HeroSnapshot> = {}): HeroSnapshot => ({ ...createWorldSnapshot().hero, ...changes })
const moving = (changes: Partial<HeroSnapshot> = {}) => hero({ x: 3, previousX: 0, ...changes })
const cooldowns = (first: number) => Float32Array.of(first, 0, 0, 0, 0)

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

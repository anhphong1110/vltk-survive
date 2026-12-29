import { createHash } from 'node:crypto'
import { describe, expect, test } from 'vitest'
import type { SimEvent } from '../../src/contracts/index.ts'
import { createGearArena, seconds, type GearLoadout, type TickEvent } from './legendary.harness.ts'

const BOTH_SETS = ['thienLoi-2', 'thienLoi-4', 'huyenVu-2', 'huyenVu-4'] as const
const HURT_EVERY = seconds(1.5)

type SetEvent = Extract<SimEvent, { type: 'setTriggered' }>

function fight(loadout: GearLoadout) {
  const arena = createGearArena({
    actives: ['lienLoi', 'thienLoiVong'],
    buffs: ['hoTheLoiCuong'],
    critChance: 0.5,
    maxHp: 2000,
    ...loadout,
  })
  const { hero } = arena.sim.snapshot
  const foes = [70, 110, -60].map((dx, index) => arena.spawn(hero.x + dx, hero.z + index * 30))
  const events: TickEvent[] = []
  for (let tick = 0; tick < seconds(10); tick += 1) {
    if (tick % HURT_EVERY === HURT_EVERY - 1) arena.rt.damageHero(300, foes[0]!.slot)
    events.push(...arena.run(1, { buffSlot0: true }))
  }
  const { enemies } = arena.sim.snapshot
  const enemyHp = Array.from(arena.rt.enemies.hp.subarray(0, enemies.count))
  const hits = events.flatMap(({ event }) => (event.type === 'enemyDamaged' ? [event] : []))
  const outcome = {
    enemyHp,
    heroHp: hero.hp,
    shield: hero.shield,
    hits: hits.length,
    crits: hits.filter(({ critical }) => critical).length,
    eventOrder: digest(events.flatMap(({ tick, event }) => (event.type === 'setTriggered' ? [] : [`${tick} ${event.type}`]))),
  }
  return { arena, events, outcome }
}

const digest = (lines: readonly string[]) => createHash('sha1').update(lines.join('\n')).digest('hex')

const setTriggers = (events: readonly TickEvent[]) =>
  events.flatMap(({ tick, event }) => (event.type === 'setTriggered' ? [{ tick, ...(event as SetEvent) }] : []))

describe('the display event for a four-piece set', () => {
  test('names the Thiên Lôi strike once per cooldown, at the foe it struck', () => {
    const { events } = fight({ sets: ['thienLoi-2', 'thienLoi-4'] })
    const fired = setTriggers(events)

    expect(fired.length).toBeGreaterThanOrEqual(5)
    expect(new Set(fired.map(({ setId, trigger }) => `${setId} ${trigger}`))).toEqual(new Set(['thienLoi hit']))
    for (let index = 1; index < fired.length; index += 1) {
      expect(fired[index]!.tick - fired[index - 1]!.tick).toBeGreaterThanOrEqual(seconds(1.5))
    }
    for (const { tick, x, z } of fired) {
      const struck = events.some(({ tick: at, event }) =>
        at === tick && event.type === 'enemyDamaged' && event.x === x && event.z === z)
      expect(struck).toBe(true)
    }
  })

  test('names both Huyền Vũ procs at the hero', () => {
    const { arena, events } = fight({ sets: ['huyenVu-2', 'huyenVu-4'] })
    const fired = setTriggers(events)
    const { x, z } = arena.sim.snapshot.hero

    expect(fired.map(({ setId }) => setId)).toEqual(fired.map(() => 'huyenVu'))
    expect(fired.map(({ trigger }) => trigger)).toContain('buffCast')
    expect(fired.map(({ trigger }) => trigger)).toContain('shieldBreak')
    for (const event of fired) expect([event.x, event.z]).toEqual([x, z])
    const breaks = fired.filter(({ trigger }) => trigger === 'shieldBreak')
    for (let index = 1; index < breaks.length; index += 1) {
      expect(breaks[index]!.tick - breaks[index - 1]!.tick).toBeGreaterThanOrEqual(seconds(6))
    }
  })

  test('stays quiet for two pieces and for a relic', () => {
    const { events } = fight({ sets: ['thienLoi-2', 'huyenVu-2'], relic: 'relic:chuongNgocNut' })

    expect(setTriggers(events)).toEqual([])
  })

  test('leaves the fight as the base commit fought it', () => {
    const first = fight({ sets: BOTH_SETS, relic: 'relic:chuongNgocNut' })
    const second = fight({ sets: BOTH_SETS, relic: 'relic:chuongNgocNut' })

    expect(second.outcome).toEqual(first.outcome)
    expect(first.outcome).toEqual(BASE_OUTCOME)
  })
})

const BASE_OUTCOME = {
  enemyHp: [50000000, 49998955, 49999033, 49999597],
  heroHp: 1729.705882352941,
  shield: 0,
  hits: 93,
  crits: 48,
  eventOrder: '1a827144a3ddaaedcba994110b88c0cd687d4a54',
}

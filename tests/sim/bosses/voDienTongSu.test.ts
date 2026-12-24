import { describe, expect, test } from 'vitest'
import { STEP, stepWorld } from '../../../src/sim/world'
import { IDLE, run } from '../setup'
import { bossOf, immortal, lost, watch } from './bossArena'

describe('Vô Diện Tông Sư', () => {
  function signatures(seconds: number) {
    const world = immortal(20)
    const boss = bossOf(world)
    const seen = new Map<string, string>()
    let casts = boss.casts
    let before = new Set(world.telegraphs)
    watch(world, seconds, () => {
      const fresh = world.telegraphs.filter((telegraph) => !before.has(telegraph))
      before = new Set(world.telegraphs)
      if (boss.casts === casts) return
      casts = boss.casts
      const shots = world.shots.filter((shot) => shot.owner === 'enemy' && shot.remaining > 4.45)
      const shapes = fresh.map((t) => `${t.shape}:${t.size}:${t.linger ? 'linger' : 'once'}`)
      seen.set(boss.element, `${[...new Set(shapes)].join()}|${shots.length > 0 ? 'shots' : ''}`)
    })
    return seen
  }

  test('dùng đủ 5 hành trong 60 giây, mỗi hành một kiểu đòn khác nhau', () => {
    const seen = signatures(60)

    expect([...seen.keys()].sort()).toEqual(['hoa', 'kim', 'moc', 'tho', 'thuy'])
    expect(new Set(seen.values()).size).toBe(5)
    expect([...seen.values()]).not.toContain('|')
  })

  test('mọi vùng báo đều ít nhất 0,7 giây và có gây sát thương', () => {
    const world = immortal(20)
    watch(world, 20, () => {
      for (const telegraph of world.telegraphs) {
        expect(telegraph.total).toBeGreaterThanOrEqual(0.7)
        expect(telegraph.damage).toBeGreaterThan(0)
      }
    })

    expect(lost(world)).toBeGreaterThan(0)
  })

  test('vùng độc còn lại sau khi báo, và phản đòn trúng boss', () => {
    const world = immortal(20)
    world.build.neigong = 'phanDon'
    const boss = bossOf(world)
    Object.assign(boss, { casts: 1, attackIn: 0 })
    stepWorld(world, IDLE)
    boss.attackIn = 100
    const [warning] = world.telegraphs
    run(world, warning.total - 2 * STEP)
    expect(world.areas).toEqual([])
    run(world, 4 * STEP)

    const fields = world.areas.filter((area) => area.owner === 'enemy')
    expect(fields).toHaveLength(3)
    expect(fields[0]).toMatchObject({ x: warning.x, y: warning.y, radius: warning.size })
    expect(boss.hp).toBeLessThan(boss.maxHp)
    run(world, 4)
    expect(world.areas).toEqual([])
  })
})

import { describe, expect, test } from 'vitest'
import { CHARACTERS, NEIGONGS } from '../../src/data/characters'
import { ENEMIES } from '../../src/data/enemies'
import { SECTS } from '../../src/data/sects'
import { SKILLS, skillById } from '../../src/data/skills'
import { ELEMENTS, type Level3Effect, type Tag } from '../../src/data/types'
import { FINAL_WAVE, waveDef } from '../../src/data/waves'

describe('nội dung', () => {
  test('đủ nội dung', () => {
    expect(SECTS).toHaveLength(10)
    expect(CHARACTERS).toHaveLength(10)
    expect(SKILLS).toHaveLength(40)
  })

  test('mỗi hành hai phái, mỗi phái bốn chiêu', () => {
    for (const e of ELEMENTS) expect(SECTS.filter((s) => s.element === e)).toHaveLength(2)
    for (const s of SECTS) expect(SKILLS.filter((k) => k.sect === s.id)).toHaveLength(4)
  })

  test('chiêu khởi đầu thuộc phái mình', () => {
    for (const c of CHARACTERS) expect(skillById(c.starter).sect).toBe(c.sect)
  })

  test('mỗi nhân vật có một nội công riêng', () => {
    expect(new Set(CHARACTERS.map((c) => c.neigong)).size).toBe(10)
    expect(NEIGONGS.map((n) => n.id).sort()).toEqual(CHARACTERS.map((c) => c.neigong).sort())
  })

  test('cấp sau mạnh hơn cấp trước', () => {
    for (const k of SKILLS)
      for (let i = 1; i < k.levels.length; i++)
        expect(k.levels[i].damage / k.levels[i].cooldown).toBeGreaterThan(k.levels[i - 1].damage / k.levels[i - 1].cooldown)
  })

  test('cấp 4 rộng hơn hoặc thêm tia, cấp sau không co lại', () => {
    for (const k of SKILLS) {
      const [first, second] = [k.levels[0], k.levels[3]]
      expect(second.radius > first.radius || second.count > first.count, k.id).toBe(true)
      for (let i = 1; i < k.levels.length; i++) {
        expect(k.levels[i].radius, k.id).toBeGreaterThanOrEqual(k.levels[i - 1].radius)
        expect(k.levels[i].count, k.id).toBeGreaterThanOrEqual(k.levels[i - 1].count)
      }
    }
  })

  test('hiệu ứng cấp 7 không trùng nhãn hiệu ứng sẵn có', () => {
    const tagOfEffect: Partial<Record<Level3Effect, Tag>> = { burn: 'chay', poison: 'doc', slow: 'cham', leech: 'hutMau' }
    const duplicated = SKILLS.filter((k) => k.tags.some((tag) => tag === tagOfEffect[k.level3Effect]))
    expect(duplicated.map((k) => k.id)).toEqual([])
  })

  test('giá cấp 1 từ 15 đến 30 bạc', () => {
    for (const k of SKILLS) {
      expect(k.price, k.id).toBeGreaterThanOrEqual(15)
      expect(k.price, k.id).toBeLessThanOrEqual(30)
    }
  })

  test('id không trùng', () => expect(new Set(SKILLS.map((k) => k.id)).size).toBe(40))

  test('tra id lạ thì báo lỗi', () => {
    expect(() => skillById('khongCo')).toThrow('khongCo')
  })

  test('màn thường sinh quái không ít hơn 4 + 0,8 mỗi giây cho mỗi màn đã qua', () => {
    for (let wave = 1; wave <= FINAL_WAVE; wave++) {
      const { boss, spawnRate } = waveDef(wave)
      if (!boss) expect(spawnRate, `màn ${wave}`).toBeGreaterThanOrEqual(4 + 0.8 * (wave - 1))
    }
  })

  test('quái thường chạm vào gây không quá 20 sát thương vì không có báo trước', () => {
    for (const { id, damage } of Object.values(ENEMIES)) expect(damage, id).toBeLessThanOrEqual(20)
  })

  test('chiêu khởi đầu hạ chum tinh màn 1 trong hai đòn', () => {
    const hp = ENEMIES.thoPhi.hp * waveDef(1).hpScale
    for (const { starter } of CHARACTERS)
      expect(2 * skillById(starter).levels[0].damage, starter).toBeGreaterThanOrEqual(hp)
  })
})

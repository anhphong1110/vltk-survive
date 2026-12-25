import { describe, expect, test } from 'vitest'
import { aimHero } from '../../src/sim/aim'
import { createHero } from '../../src/sim/hero'
import { buffSide, createPointer } from '../../src/view/pointer'

const LETTERBOXED = { x: 0, y: 60, w: 1280, h: 720 }
const HERO = { x: 480, y: 270 }

describe('con trỏ', () => {
  test('ngắm đúng toạ độ thế giới, kể cả khi canvas có viền đen', () => {
    const pointer = createPointer()
    pointer.move(640, 420, LETTERBOXED)
    expect(pointer.aimFrom(HERO)).toEqual({ x: 480, y: 270 })
    pointer.move(960, 240, LETTERBOXED)
    expect(pointer.aimFrom(HERO)).toEqual({ x: 640, y: 180 })
  })

  test('chưa di chuột thì chưa ngắm', () => {
    expect(createPointer().aimFrom(HERO)).toBeNull()
  })

  test('rời khung thì không ngắm lại, dù nhân vật chạy và camera dừng ở mép sân', () => {
    const pointer = createPointer()
    pointer.move(960, 420, LETTERBOXED)
    pointer.leave()
    expect(pointer.aimFrom({ x: 10, y: 270 })).toBeNull()
  })

  test('toạ độ ngoài khung tính như đã rời khung', () => {
    const pointer = createPointer()
    pointer.move(640, 420, LETTERBOXED)
    pointer.move(640, 30, LETTERBOXED)
    expect(pointer.aimFrom(HERO)).toBeNull()
  })

  test('đổi cỡ khung giữa trận: cùng một điểm trên hình cho cùng toạ độ thế giới', () => {
    const pointer = createPointer()
    pointer.move(320, 240, LETTERBOXED)
    const before = pointer.aimFrom(HERO)
    pointer.move(100 + 160, 90, { x: 100, y: 0, w: 640, h: 360 })
    expect(pointer.aimFrom(HERO)).toEqual(before)
  })

  test('con trỏ nằm đúng trên nhân vật thì giữ hướng cũ, không có NaN', () => {
    const hero = createHero(100)
    const pointer = createPointer()
    pointer.move(640, 420, LETTERBOXED)
    aimHero(hero, pointer.aimFrom(hero))
    expect(hero.aim.dir).toEqual({ x: 0, y: 1 })
  })

  test.each([
    [0, false, 0],
    [2, false, 1],
    [0, true, 1],
    [1, false, null],
  ])('nút %i, ctrl %s cho buff bên %s', (button, ctrlKey, side) => {
    expect(buffSide({ button, ctrlKey })).toBe(side)
  })
})

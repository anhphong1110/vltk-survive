import type { Scene } from 'phaser'
import { describe, expect, test, vi } from 'vitest'
import { applyDisplay, displayScale } from '../../src/view/display'
import { shakeFor } from '../../src/view/shake'

describe('độ nét', () => {
  test.each([
    [1280, 720, 1, 2],
    [1280, 720, 2, 4],
    [2560, 1440, 2, 4],
    [500, 300, 1, 1],
    [1600, 720, 1, 2],
  ])('cửa sổ %ix%i, mật độ %i cho tỉ lệ %i', (width, height, dpr, scale) => {
    expect(displayScale(width, height, dpr)).toBe(scale)
  })

  test('đổi tỉ lệ giữa chừng thì camera và chữ đang hiện đổi theo', () => {
    const listeners: (() => void)[] = []
    const camera = { setOrigin: vi.fn(), setZoom: vi.fn() }
    camera.setOrigin.mockReturnValue(camera)
    const text = { setResolution: vi.fn() }
    const scale = { width: 1280, on: (_event: string, listener: () => void) => listeners.push(listener), off: vi.fn() }
    const scene = { scale, cameras: { main: camera }, children: { list: [text, {}] }, events: { once: vi.fn() } }

    applyDisplay(scene as unknown as Scene)
    expect(camera.setOrigin).toHaveBeenLastCalledWith(0, 0)
    expect(camera.setZoom).toHaveBeenLastCalledWith(2)

    scale.width = 1920
    for (const listener of listeners) listener()

    expect(camera.setZoom).toHaveBeenLastCalledWith(3)
    expect(text.setResolution).toHaveBeenLastCalledWith(3)
  })

  test('độ rung tính theo khung 640x360 không đổi khi camera phóng to', () => {
    const shake = vi.fn()
    const scene = (zoom: number) => ({ cameras: { main: { zoom, shake } } }) as unknown as Scene

    shakeFor(scene(1), { type: 'heroHit', x: 0, y: 0, amount: 1 })
    shakeFor(scene(4), { type: 'heroHit', x: 0, y: 0, amount: 1 })

    const [[, plain], [, zoomed]] = shake.mock.calls
    expect(zoomed * 4 * 4).toBeCloseTo(plain)
  })
})

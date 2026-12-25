import type { Scene } from 'phaser'
import { expect, test, vi } from 'vitest'
import { createPainter } from '../../src/view/painter'

vi.mock('phaser', () => ({ BlendModes: {} }))

test('ảnh dùng lại cho hình vẽ không còn bị lật', () => {
  let flipped = false
  const image: unknown = new Proxy(
    {},
    {
      get: (_target, method) => (value: boolean) => {
        if (method === 'setFlipX') flipped = value
        return image
      },
    },
  )
  const painter = createPainter({ add: { image: () => image } } as unknown as Scene, 0)
  painter.begin()
  painter.sprite('hero', 'idle-front/0', 0, 0, { flip: true })
  painter.begin()
  painter.draw('disc', 0, 0, 4, 4, 0xffffff)
  expect(flipped).toBe(false)
})

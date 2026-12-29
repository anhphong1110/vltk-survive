import { h, render } from 'preact'
import { describe, expect, test, vi } from 'vitest'
import { ArtIcon } from '../../src/ui/components/ArtIcon.tsx'
import { FoePortrait, FoeTints } from '../../src/ui/components/FoePortrait.tsx'
import { GemCard } from '../../src/ui/shop/ShelfCards.tsx'
import { fakeContainer, rerendered } from './fakeDom.ts'

const url = (path: string) => `${import.meta.env.BASE_URL}assets/art/icons/${path}.webp`
const skill = (id: 'lienLoi' | 'loiTrong') =>
  h(ArtIcon, { icon: { group: 'skills', id }, fallback: h('b', null, 'LL') })

describe('ArtIcon in a real Preact tree', () => {
  test('sets lazy loading before the source so the browser can defer it', () => {
    const { container, parent } = fakeContainer()
    render(skill('lienLoi'), parent)
    const names = [...container.findAll('img')[0]!.attributes.keys()]

    expect(names.indexOf('loading')).toBeLessThan(names.indexOf('src'))
    expect(names.indexOf('decoding')).toBeLessThan(names.indexOf('src'))
  })

  test('drops a broken image for the old mark, then tries the next icon', async () => {
    const { container, parent } = fakeContainer()
    render(skill('lienLoi'), parent)
    container.findAll('img')[0]!.fire('error')
    await rerendered()

    expect(container.findAll('img')).toEqual([])
    expect(container.findAll('b')).toHaveLength(1)

    render(skill('loiTrong'), parent)

    expect(container.findAll('img').map((image) => image.attributes.get('src'))).toEqual([url('skills/loiTrong')])
  })
})

describe('a foe portrait in the collection', () => {
  const art = (file: string) => `${import.meta.env.BASE_URL}assets/art/${file}`
  const portrait = () =>
    h('div', null, h(FoeTints, null), h(FoePortrait, { kind: 'hongDangNuongTu', element: 'hoa' }))

  test('crops the standing frame lazily and tints only the scarf mask', () => {
    const { container, parent } = fakeContainer()
    render(portrait(), parent)
    const images = container.findAll('img')
    const [body, scarf] = images

    expect(images.map((image) => image.attributes.get('src'))).toEqual(
      [art('stage/more.png'), art('stage/more-accents.png')])
    for (const image of images) {
      const names = [...image.attributes.keys()]
      expect(names.indexOf('loading')).toBeLessThan(names.indexOf('src'))
      expect(image.attributes.get('alt')).toBe('')
      expect(image.style.objectPosition).toBe('0 -480px')
    }
    expect(body!.style.filter).toBeUndefined()
    const tint = /url\(#(.+)\)/.exec(scarf!.style.filter!)![1]
    expect(container.findAll('filter').map((filter) => filter.attributes.get('id'))).toContain(tint)
    expect(container.spokenText.trim()).toBe('')
  })

  test('leaves nothing behind when the picture is missing', async () => {
    const { container, parent } = fakeContainer()
    render(portrait(), parent)
    container.findAll('img')[0]!.fire('error')
    await rerendered()

    expect(container.findAll('img')).toEqual([])
  })
})

describe('the shop gem card', () => {
  test('names the element exactly once while the icon loads and after it arrives', async () => {
    const { container, parent } = fakeContainer()
    const card = {
      kind: 'gem',
      index: 0,
      tier: 1,
      sold: false,
      gemId: 'moc-1',
      name: 'Ngọc Thanh 1',
      effect: '+1',
      element: { id: 'moc', name: 'Mộc' },
      buy: { price: 10, blocked: null },
    } as const
    render(h(GemCard, { card, onBuy: vi.fn() }), parent)
    const spoken = () => container.spokenText.split('Hành Mộc').length - 1

    expect(spoken()).toBe(1)

    container.findAll('img')[0]!.fire('load')
    await rerendered()

    expect(container.findAll('img')).toHaveLength(1)
    expect(spoken()).toBe(1)
  })
})

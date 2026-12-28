import { readFileSync } from 'node:fs'
import type { VNode } from 'preact'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { ART_ERROR } from '../../src/ui/bootError.ts'
import { ArtNotice } from '../../src/ui/components/ArtNotice.tsx'

const state = vi.hoisted(() => ({ dismissed: false }))

vi.mock('preact/hooks', () => ({
  useState: () => [state.dismissed, (next: boolean) => (state.dismissed = next)],
  useRef: <T>(current: T) => ({ current }),
  useEffect: () => undefined,
}))

type Node = VNode<Record<string, unknown> & { children?: unknown }>

function elements(node: unknown): Node[] {
  if (Array.isArray(node)) return node.flatMap(elements)
  if (typeof node !== 'object' || node === null) return []
  const element = node as Node
  return [element, ...elements(element.props.children)]
}

const texts = (node: unknown): string[] => {
  if (typeof node === 'string') return [node]
  if (Array.isArray(node)) return node.flatMap(texts)
  if (typeof node !== 'object' || node === null) return []
  return texts((node as Node).props.children)
}

const shown = (artState: 'loading' | 'ready' | 'failed', inBattle: boolean, zoneArtFailed = false) =>
  ArtNotice({ art: { state: artState, inBattle, zoneArtFailed } })

const click = (view: unknown, label: string) => {
  const button = elements(view).find((element) => element.type === 'button' && texts(element).includes(label))!
  ;(button.props.onClick as () => void)()
}

afterEach(() => {
  state.dismissed = false
  vi.unstubAllGlobals()
})

describe('art notice', () => {
  test('says nothing once the art is in', () => {
    expect(shown('ready', true)).toBeNull()
    expect(shown('ready', false)).toBeNull()
  })

  test('notes a missing scene in battle without covering it or taking input', () => {
    const view = shown('ready', true, true)

    expect(texts(view)).toEqual(['Một số hình chưa tải được. Bạn vẫn chơi tiếp được.'])
    expect(elements(view).map((element) => element.props.class)).toEqual(['art-missing'])
    expect(shown('ready', false, true)).toBeNull()
    const style = readFileSync('src/ui/styles/t29.css', 'utf8')
    expect(style.match(/\.art-missing\s*\{([^}]*)\}/)?.[1]).toContain('pointer-events: none')
  })

  test('tells a player in battle the art is still coming, but never over menus', () => {
    expect(texts(shown('loading', true))).toEqual(['Đang tải hình…'])
    expect(shown('loading', false)).toBeNull()
  })

  test('offers only a page reload in a battle without art', () => {
    const reload = vi.fn()
    vi.stubGlobal('location', { reload })
    const view = shown('failed', true)

    expect(texts(view)).toContain(ART_ERROR)
    expect(elements(view).filter((element) => element.type === 'button')).toHaveLength(1)
    click(view, 'Tải lại trang')
    expect(reload).toHaveBeenCalled()
  })

  test('lets a player in the menus close the notice and still shows it in battle', () => {
    click(shown('failed', false), 'Đóng')

    expect(shown('failed', false)).toBeNull()
    expect(texts(shown('failed', true))).toContain(ART_ERROR)
  })
})

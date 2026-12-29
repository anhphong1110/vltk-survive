import { Fragment, h, type ComponentChildren, type VNode } from 'preact'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import type { IconRef } from '../../src/art/iconIndex.ts'
import { ArtIcon } from '../../src/ui/components/ArtIcon.tsx'
import { GearTile } from '../../src/ui/components/GearTile.tsx'
import { ActionBar } from '../../src/ui/hud/ActionBar.tsx'
import { SectSelectScreen } from '../../src/ui/screens/SectSelectScreen.tsx'
import { SkillNode } from '../../src/ui/skillTree/SkillGrid.tsx'
import { SlotBar } from '../../src/ui/skillTree/SlotBar.tsx'
import { SECT_SPECS, TREE_ONLY_SKILLS } from '../../src/contracts/skills.ts'
import type { AppVm } from '../../src/view-models/app/appTypes.ts'
import { createHudVm } from '../../src/view-models/hud/hudVm.ts'
import type { SkillNodeVm, SkillTreeVm } from '../../src/view-models/journey/skillTreeVm.ts'
import { rarityVm } from '../../src/view-models/shared/gearLabels.ts'

const hooks = vi.hoisted(() => ({ state: new Map<string, unknown>(), owner: '' }))

vi.mock('preact/hooks', () => ({
  useState: (initial: unknown) => {
    const owner = hooks.owner
    if (!hooks.state.has(owner)) hooks.state.set(owner, initial)
    return [hooks.state.get(owner), (next: unknown) => hooks.state.set(owner, next)]
  },
  useRef: <T>(current: T) => ({ current }),
  useEffect: () => undefined,
}))

type Props = Record<string, unknown> & { children?: unknown }
type Node = VNode<Props>

function render(node: unknown, path = 'root'): Node[] {
  if (Array.isArray(node)) return node.flatMap((child, index) => render(child, `${path}.${index}`))
  if (typeof node !== 'object' || node === null) return []
  const element = node as Node
  const { type, props } = element
  if (typeof type === 'function' && type !== Fragment) {
    const owner = `${path}>${type.name}:${element.key ?? ''}`
    hooks.owner = owner
    return render((type as (props: Props) => ComponentChildren)(props), owner)
  }
  return [element, ...render(props.children, `${path}>${String(element.key ?? '')}`)]
}

const text = (node: unknown): string => {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(text).join('')
  if (typeof node !== 'object' || node === null) return ''
  return text((node as Node).props.children)
}

const images = (nodes: Node[]) => nodes.filter((node) => node.type === 'img')
const sources = (nodes: Node[]) => images(nodes).map((image) => image.props.src)
const fire = (nodes: Node[], event: 'onLoad' | 'onError') => (images(nodes)[0]!.props[event] as () => void)()
const marks = (nodes: Node[]) => nodes.filter((node) => node.props.class === 'art-icon-mark').map(text)
const labels = (nodes: Node[]) => nodes.map((node) => node.props['aria-label']).filter(Boolean)
const url = (path: string) => `${import.meta.env.BASE_URL}assets/art/icons/${path}.webp`

const icon = (ref: IconRef) => render(h(ArtIcon, { icon: ref, fallback: h('b', null, 'LL') }))

beforeEach(() => hooks.state.clear())

describe('ArtIcon', () => {
  const skill = { group: 'skills', id: 'lienLoi' } as const

  test('asks for the painted file and keeps the old mark until it arrives', () => {
    const first = icon(skill)
    expect(images(first)[0]!.props).toMatchObject({ src: url('skills/lienLoi'), alt: '', loading: 'lazy', decoding: 'async' })
    expect(first.filter((node) => node.type === 'b').map(text)).toEqual(['LL'])

    fire(first, 'onLoad')
    expect(sources(icon(skill))).toEqual([url('skills/lienLoi')])
    expect(icon(skill).some((node) => node.type === 'b')).toBe(false)
  })

  test('finds the file behind a data ID and never requests an unknown one', () => {
    expect(sources(icon({ group: 'relic', id: 'relic:hoLoGom' }))).toEqual([url('relic/hoLoGom')])
    expect(images(icon({ group: 'gear', id: 'gear:khongCo' }))).toEqual([])
  })

  test('paints gear by template and legendary gear by effect', () => {
    const tile = (templateId: 'gear:thietKiem' | 'gear:canLongVan', legendaryId: 'canLongVan' | null) =>
      sources(render(h(GearTile, { item: { slot: 'weapon', rarity: rarityVm('rare'), templateId, legendaryId } })))

    expect(tile('gear:thietKiem', null)).toEqual([url('gear/thietKiem')])
    expect(tile('gear:canLongVan', 'canLongVan')).toEqual([url('legendary/canLongVan')])
  })
})

describe('icons on buttons', () => {
  test('shows the hero and draws the sect icons from the skill IDs, whatever the card calls them', () => {
    const card = {
      sectId: 'huyenLoi', name: 'Huyền Lôi', leader: 'Trương Cổ', element: 'Thổ', elementId: 'tho',
      style: '', skills: ['?'], playable: true, lockText: null,
    } as const
    const screen = render(h(SectSelectScreen, { vm: { sects: [card] } as unknown as AppVm, dispatch: vi.fn() }))
    const painted = SECT_SPECS.huyenLoi.activeSkills.filter((id) => !TREE_ONLY_SKILLS.includes(id))
    const portrait = `${import.meta.env.BASE_URL}assets/art/heroes/truongCo/portrait.webp`

    expect(sources(screen)).toEqual([portrait, ...painted.map((id) => url(`skills/${id}`))])
  })

  test('keeps the action bar names, marks the B variant and leaves empty slots as text', () => {
    const hud = createHudVm()
    Object.assign(hud.skills[0]!, { skillId: 'lienLoi', name: 'Liên Lôi', glyph: 'LL', level: 4, variant: 'B' })
    Object.assign(hud.buffs[0]!, { skillId: 'hoTheLoiCuong', name: 'Hộ Thể Lôi Cương', glyph: 'HT' })
    const bar = render(h(ActionBar, { hud, touch: false, onDash: vi.fn(), onBuff: vi.fn(), onToggleAutoAim: vi.fn() }))

    expect(sources(bar)).toEqual([url('skills/lienLoi'), url('skills/hoTheLoiCuong')])
    expect(labels(bar)).toEqual(['Liên Lôi', 'Hộ Thể Lôi Cương', 'Buff trống'])
    expect(marks(bar)).toEqual(['B'])
    expect(bar.filter((node) => node.props.class === 'hud-skill empty').map(text)).toContain('—')
  })

  test('keeps the slot bar names', () => {
    const badge = { skillId: 'lienLoi', name: 'Liên Lôi', glyph: 'LL', level: 4, kind: 'active', variant: 'A' } as const
    const tree = {
      slots: [{ index: 0, kind: 'active', key: '1', skill: badge }, { index: 1, kind: 'active', key: '2', skill: null }],
      reserve: [],
    } as unknown as SkillTreeVm
    const bar = render(h(SlotBar, { tree, swap: null, onSlot: vi.fn(), onReserve: vi.fn(), onCancel: vi.fn(), onSwap: vi.fn() }))

    expect(labels(bar)).toEqual(['6 ô đang dùng', 'Ô 1: Liên Lôi, cấp 4', 'Ô 2: trống'])
    expect(sources(bar)).toEqual([url('skills/lienLoi')])
    expect(marks(bar)).toEqual(['A'])
  })

  test('keeps the skill node name', () => {
    const node = {
      skillId: 'lienLoi', name: 'Liên Lôi', label: 'Liên Lôi, cấp 4 trên 6', glyph: 'LL',
      state: 'equipped', kind: 'active', level: 4, variant: 'B',
    } as unknown as SkillNodeVm
    const peek = { peek: null, down: vi.fn(), move: vi.fn(), release: vi.fn(), consumeClick: () => false }
    const drawn = render(h(SkillNode, { node, selected: false, peek, onPick: vi.fn() }))

    expect(labels(drawn)).toEqual(['Liên Lôi, cấp 4 trên 6'])
    expect(sources(drawn)).toEqual([url('skills/lienLoi')])
    expect(marks(drawn)).toEqual(['B'])
  })
})

import { buffById, BUFFS } from '../../../../src/data/buffs'
import { PERKS } from '../../../../src/data/perks'
import { THO_SKILLS } from '../../../../src/data/skills/tho'
import { HUYEN_LOI_TREE } from '../../../../src/data/trees/huyenLoi'
import { VARIANTS } from '../../../../src/data/variants'
import { button, el } from '../../dom'
import type { EffectId } from '../../effects'
import { ICON_IDS } from '../../catalog'
import { pickSkill, SKILL_IDS } from '../pickers'
import { iconCanvas, nameOf, type Gallery } from '../store'

const { nodes, lanes } = HUYEN_LOI_TREE
const TREE = [
  { title: 'Gốc', ids: [nodes.root, nodes.sharedBuff] },
  { title: `Nhánh ${lanes.a}`, ids: [nodes.skillA, nodes.buffA, nodes.perkA] },
  { title: `Nhánh ${lanes.b}`, ids: [nodes.skillB, nodes.buffB, nodes.perkB] },
  { title: 'Tuyệt chiêu', ids: [nodes.ultimate] },
]

const describe = (id: string) =>
  THO_SKILLS.find(s => s.id === id)?.description ??
  PERKS.find(p => p.id === id)?.description ??
  buffById(id as (typeof BUFFS)[number]['id']).description

export function renderIcons(gallery: Gallery, host: HTMLElement) {
  host.replaceChildren(
    ...ICON_IDS.map(id =>
      el('figure', { className: 'icon-card' },
        el('div', {}, iconCanvas(gallery.images, id, 22), iconCanvas(gallery.images, id, 88)),
        el('figcaption', {}, nameOf(id)),
      ),
    ),
  )
}

export function renderTree(gallery: Gallery, host: HTMLElement) {
  gallery.config.watch(({ skill }) => {
    const node = (id: string) => {
      const press = () => pickSkill(gallery, id as EffectId)
      const card = button('', press, { className: 'node', ariaPressed: String(id === skill) })
      card.append(iconCanvas(gallery.images, id, 44), el('strong', {}, nameOf(id)), el('span', {}, describe(id)))
      return card
    }
    host.replaceChildren(
      ...TREE.map(({ title, ids }) => el('div', { className: 'lane' }, el('h3', {}, title), ...ids.map(node))),
    )
  })
}

export function renderVariants(gallery: Gallery, host: HTMLElement) {
  const attacks = SKILL_IDS.filter(id => VARIANTS.some(v => v.skillId === id))
  host.replaceChildren(
    ...attacks.map(skill =>
      el('div', { className: 'lane' },
        el('h3', {}, `${nameOf(skill)} · chọn 1 ở cấp 4`),
        ...VARIANTS.filter(v => v.skillId === skill).map(variant => {
          const press = () => {
            const rank = Math.max(4, gallery.config.get().rank) as 4 | 7 | 10
            gallery.config.set({ skill, variant: variant.id, rank })
            document.getElementById('view')!.scrollIntoView({ block: 'nearest' })
          }
          return el('article', { className: 'card' },
            iconCanvas(gallery.images, skill, 36, variant.name[0]),
            el('strong', {}, variant.name),
            el('p', {}, variant.benefit),
            el('p', { className: 'cost' }, variant.tradeoff),
            button('Xem thử', press),
          )
        }),
      ),
    ),
  )
}

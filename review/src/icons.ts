import { iconUrl } from '../../src/art/iconIndex.ts'
import { ICON_ITEMS, ICON_SHELVES, type IconItem } from './catalog.ts'
import { el } from './dom.ts'
import type { Feedback } from './feedback.ts'
import { markControl } from './marks.ts'
import { report, whenFirstSeen } from './stage.ts'

const GAME_SIZE_PX = 32
const LARGE_SIZE_PX = 128

export function mountIcons(section: HTMLElement, feedback: Feedback): void {
  const pictures = new Map<IconItem, readonly HTMLImageElement[]>()
  const lost = new Set<string>()
  let waiting = ICON_ITEMS.length * 2

  const settle = () => {
    waiting -= 1
    report(section, {
      ready: waiting === 0,
      notice: lost.size ? `Không tải được hình: ${[...lost].join(' · ')}` : '',
    })
  }

  const card = (item: IconItem) => {
    const images = [GAME_SIZE_PX, LARGE_SIZE_PX].map((size) =>
      el('img', { width: size, height: size, alt: item.name }))
    pictures.set(item, images)
    const node = el('figure', {},
      el('div', {}, ...images), el('figcaption', { textContent: item.label }), markControl(feedback, item))
    images.forEach((image) => {
      image.addEventListener('load', settle)
      image.addEventListener('error', () => {
        lost.add(item.name)
        node.classList.add('lost')
        settle()
      })
    })
    return node
  }

  section.querySelector('.list')!.append(...ICON_SHELVES.flatMap(({ title, items }) =>
    [el('h3', { textContent: title }), el('div', { className: 'shelf' }, ...items.map(card))]))

  whenFirstSeen(section, () => {
    for (const [{ icon }, images] of pictures) images.forEach((image) => (image.src = iconUrl(icon)))
  })
}

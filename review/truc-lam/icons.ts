import { SPELL_NAMES, SPELLS } from './spells'
import type { Images } from './stage'

const CELL = 256
const SHOWN_SIZES = [22, 88]
const VERSIONS = [
  { key: 'pilot/baseline.png', title: 'Chi tiết (bản 01)' },
  { key: 'pilot/nostalgia.png', title: 'Hoài niệm (mới)' },
]

function icon(image: HTMLImageElement | undefined, column: number, size: number, title: string) {
  const canvas = document.createElement('canvas')
  const ratio = window.devicePixelRatio || 1
  canvas.width = canvas.height = Math.round(size * ratio)
  canvas.style.width = canvas.style.height = `${size}px`
  canvas.title = `${title} ${size}px`
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  if (image) ctx.drawImage(image, column * CELL, 0, CELL, CELL, 0, 0, canvas.width, canvas.height)
  return canvas
}

export function renderIcons(host: HTMLElement, images: Images) {
  host.replaceChildren()
  SPELLS.forEach((spell, column) => {
    const row = document.createElement('div')
    row.className = 'icon-row'
    const name = document.createElement('strong')
    name.textContent = SPELL_NAMES[spell]
    row.append(name)
    for (const { key, title } of VERSIONS) {
      const group = document.createElement('figure')
      const slots = document.createElement('div')
      slots.className = 'slots'
      for (const size of SHOWN_SIZES) slots.append(icon(images[key], column, size, title))
      const caption = document.createElement('figcaption')
      caption.textContent = title
      group.append(slots, caption)
      row.append(group)
    }
    host.append(row)
  })
}

import { el } from '../../dom'
import type { Images } from '../../stage'
import { EXPECTED, sources, wrongSizes } from '../assets'

export function reportAssets(images: Images, missing: readonly string[], status: HTMLElement) {
  const bad = [...missing, ...wrongSizes(images).map(key => `${key} (sai cỡ)`)]
  status.dataset.missing = String(bad.length)
  status.classList.toggle('bad', bad.length > 0)
  status.textContent = bad.length
    ? `Thiếu hoặc lỗi: ${bad.join(', ')}`
    : `Đã giải mã đủ ${EXPECTED.length} ảnh cục bộ, không thiếu khung.`
}

export function renderSources(host: HTMLElement) {
  const data = sources()
  if (!data) {
    host.textContent = 'Chưa có assets/sources.json.'
    return
  }
  const entry = (name: string, value: unknown): Node[] =>
    value && typeof value === 'object'
      ? Object.entries(value).flatMap(([key, text]) => entry(`${name} · ${key}`, text))
      : [el('dt', {}, name), el('dd', {}, String(value))]
  host.replaceChildren(el('dl', {}, ...Object.entries(data).flatMap(([key, value]) => entry(key, value))))
}

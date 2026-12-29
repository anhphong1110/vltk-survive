import type { ReviewItem } from './catalog.ts'
import { el } from './dom.ts'
import type { Feedback } from './feedback.ts'

export function markControl(feedback: Feedback, { id, name }: ReviewItem): HTMLElement {
  const { marked, note } = feedback.of(id)
  const box = el('input', { type: 'checkbox', checked: marked, ariaLabel: `Cần sửa: ${name}` })
  const text = el('input', {
    type: 'text',
    value: note,
    placeholder: 'Ghi chú',
    ariaLabel: `Ghi chú: ${name}`,
  })
  const save = () => feedback.set(id, { marked: box.checked, note: text.value })
  box.addEventListener('input', save)
  text.addEventListener('input', () => {
    if (text.value.trim()) box.checked = true
    save()
  })
  return el('span', { className: 'mark' }, el('label', {}, box, 'Cần sửa'), text)
}

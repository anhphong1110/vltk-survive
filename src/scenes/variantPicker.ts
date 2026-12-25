import type { Scene } from 'phaser'
import type { VariantId } from '../data/variants'
import type { ArtsSlotView } from '../view/artsView'
import type { Box } from '../view/focus'
import type { ButtonSpec } from '../view/menu'
import { INK, panel, TEXT, THEME, write } from '../view/theme'

const AREA = { x: 8, y: 28, w: 624, h: 294 }
const CARD = { x: 16, y: 72, w: 196, h: 200, stride: 206 }

interface Picker {
  slot: ArtsSlotView
  training: boolean
  onPick(variant: VariantId): void
  onCancel(): void
}

export function variantPicker(scene: Scene, { slot, training, onPick, onCancel }: Picker): ButtonSpec[] {
  const pickable = slot.pick === 'learn' || slot.pick === 'switch'
  panel(scene, AREA, THEME.gold)
  write(scene, 320, 36, `Chọn hướng cho ${slot.name} · cấp 4`, { size: TEXT.heading, color: INK.gold, originX: 0.5 })
  const rule = training ? 'Sân tập: đổi hướng bất cứ lúc nào.' : 'Giữ đến hết lượt. Hoàn lại cấp 4 để chọn lại.'
  write(scene, 320, 56, rule, { color: INK.muted, originX: 0.5 })
  const cards = slot.options.map((option, index) => ({
    id: `variant-${index}`,
    box: { x: CARD.x + index * CARD.stride, y: CARD.y, w: CARD.w, h: CARD.h },
    label: option.name,
    face: card(option),
    selected: option.chosen,
    enabled: pickable && !option.chosen,
    onPress: () => onPick(option.id),
  }))
  const cancel = slot.pick === 'learn' ? 'Để sau · không tốn kinh nghiệm' : 'Đóng'
  return [...cards, { id: 'variant-cancel', box: { x: 190, y: 290, w: 260, h: 24 }, label: cancel, size: TEXT.body, onPress: onCancel }]
}

function card({ name, benefit, tradeoff, chosen }: ArtsSlotView['options'][number]): (scene: Scene, box: Box) => void {
  return (scene, { x, y, w, h }) => {
    const center = x + w / 2
    const width = w - 16
    write(scene, center, y + 8, name, { size: TEXT.heading, color: INK.gold, originX: 0.5 })
    write(scene, x + 8, y + 34, 'Được', { color: INK.gold })
    write(scene, x + 8, y + 48, benefit, { width })
    write(scene, x + 8, y + 112, 'Đổi lại', { color: INK.gold })
    write(scene, x + 8, y + 126, tradeoff, { width })
    if (chosen) write(scene, center, y + h - 8, 'Đang chọn', { color: INK.gold, originX: 0.5, originY: 1 })
  }
}

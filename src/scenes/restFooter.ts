import type { Scene } from 'phaser'
import type { SlotId } from '../data/trees/types'
import { nextWave, type Run } from '../sim/run'
import { restEvents } from '../sim/runEvents'
import type { ButtonSpec } from '../view/menu'
import { TEXT } from '../view/theme'
import { openOverlay } from './overlay'
import { sessionOf } from './sessionOf'

const TABS = [
  { id: 'arts', key: 'Arts', label: 'Võ Công', x: 10 },
  { id: 'shop', key: 'Shop', label: 'Cửa Hàng', x: 114 },
]

export function restFooter(scene: Scene, run: Run, slot?: SlotId): ButtonSpec[] {
  const tabs = TABS.map(({ id, key, label, x }) => ({
    id,
    box: { x, y: 328, w: 100, h: 26 },
    label,
    size: TEXT.body,
    enabled: scene.scene.key !== key,
    selected: scene.scene.key === key,
    onPress: () => scene.scene.start(key, { run, slot, focusId: id }),
  }))
  return [
    ...tabs,
    { id: 'info', box: { x: 218, y: 328, w: 98, h: 26 }, label: 'Thông tin', size: TEXT.body, onPress: () => openOverlay(scene, 'ShopInfo', { run }) },
    { id: 'menu', box: { x: 320, y: 328, w: 98, h: 26 }, label: 'Menu (Esc)', size: TEXT.body, onPress: () => openOverlay(scene, 'RunMenu', { run }) },
    nextButton(scene, run, slot),
  ]
}

function nextButton(scene: Scene, run: Run, slot?: SlotId): ButtonSpec {
  const next = { id: 'next', box: { x: 422, y: 328, w: 208, h: 26 } }
  if (run.manualOffer.length === 0) return { ...next, label: `Vào màn ${run.wave + 1}`, onPress: () => startNextWave(scene, run) }
  if (scene.scene.key === 'Manuals') return { ...next, label: 'Chọn một bí kíp', enabled: false, onPress: () => {} }
  return { ...next, label: 'Chọn bí kíp', onPress: () => scene.scene.start('Manuals', { run, slot }) }
}

export function recordRest(scene: Scene, run: Run): void {
  for (const event of restEvents(run)) sessionOf(scene).record(event)
}

function startNextWave(scene: Scene, run: Run): void {
  recordRest(scene, run)
  scene.scene.start('Battle', { run: nextWave(run) })
}

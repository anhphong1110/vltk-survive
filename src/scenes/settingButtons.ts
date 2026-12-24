import type { Scene } from 'phaser'
import { audio } from '../audio/engine'
import type { ButtonSpec } from '../view/menu'
import { settingRows, type SettingRow } from '../view/settingsView'
import { INK, panel, write } from '../view/theme'
import { sessionOf } from './sessionOf'

const ROW = { left: 120, top: 70, w: 400, h: 40, pitch: 48 }
const CONTROL_LEFT = ROW.left + 290

export function settingButtons(scene: Scene, redraw: () => void): ButtonSpec[] {
  return settingRows(sessionOf(scene).progress.settings).flatMap((row, index) => drawRow(scene, redraw, row, index))
}

function drawRow(scene: Scene, redraw: () => void, { label, value, controls }: SettingRow, index: number): ButtonSpec[] {
  const y = ROW.top + index * ROW.pitch
  const middle = y + ROW.h / 2
  panel(scene, { x: ROW.left, y, w: ROW.w, h: ROW.h })
  write(scene, ROW.left + 12, middle, label, { size: 13, originY: 0.5 })
  write(scene, ROW.left + 230, middle, value, { size: 13, color: INK.gold, originX: 0.5, originY: 0.5 })
  const width = 100 / controls.length - 4
  return controls.map((control, column) => ({
    id: control.id,
    box: { x: CONTROL_LEFT + column * (width + 4), y: y + 8, w: width, h: ROW.h - 16 },
    label: control.label,
    enabled: control.next !== null,
    onPress: () => {
      sessionOf(scene).updateSettings(control.next!)
      audio.setVolume(control.next!)
      redraw()
    },
  }))
}

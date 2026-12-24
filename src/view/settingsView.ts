import type { Settings } from '../rules/milestones'

export interface SettingControl {
  id: string
  label: string
  next: Settings | null
}

export interface SettingRow {
  label: string
  value: string
  controls: SettingControl[]
}

type Toggle = 'reduceFlash' | 'screenShake'
type Volume = 'music' | 'sfx'

const VOLUME_STEPS = 10

export function settingRows(settings: Settings): SettingRow[] {
  return [
    toggleRow(settings, 'reduceFlash', 'Giảm chớp sáng'),
    toggleRow(settings, 'screenShake', 'Rung màn hình'),
    volumeRow(settings, 'music', 'Âm lượng nhạc'),
    volumeRow(settings, 'sfx', 'Âm lượng tiếng động'),
  ]
}

function toggleRow(settings: Settings, key: Toggle, label: string): SettingRow {
  const on = settings[key]
  const next = { ...settings, [key]: !on }
  return { label, value: on ? 'Bật' : 'Tắt', controls: [{ id: key, label: on ? 'Tắt đi' : 'Bật lên', next }] }
}

function volumeRow(settings: Settings, key: Volume, label: string): SettingRow {
  return {
    label,
    value: `${Math.round(settings[key] * 100)}%`,
    controls: [
      { id: `${key}-down`, label: '−', next: stepVolume(settings, key, -1) },
      { id: `${key}-up`, label: '+', next: stepVolume(settings, key, 1) },
    ],
  }
}

function stepVolume(settings: Settings, key: Volume, direction: 1 | -1): Settings | null {
  const stepped = Math.round(settings[key] * VOLUME_STEPS + direction) / VOLUME_STEPS
  const volume = Math.min(Math.max(stepped, 0), 1)
  return volume === settings[key] ? null : { ...settings, [key]: volume }
}

import type { SettingsSave } from '../../contracts/storage.ts'

export const isCalm = (settings: {
  reducedMotion: boolean
  graphicsQuality: SettingsSave['graphicsQuality']
}): boolean => settings.reducedMotion || settings.graphicsQuality === 'low'

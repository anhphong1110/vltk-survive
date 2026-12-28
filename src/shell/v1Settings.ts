import type { SettingsSave, StorageAdapter } from '../contracts/storage.ts'
import type { SaveStore } from '../save/store.ts'

const V1_SAVE_KEY = 'docBoGiangHo'

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {}
}

function readV1Settings(storage: StorageAdapter): Record<string, unknown> {
  try {
    return record(record(JSON.parse(storage.getItem(V1_SAVE_KEY) ?? 'null')).settings)
  } catch {
    return {}
  }
}

const volume = (value: unknown) => (typeof value === 'number' && value >= 0 && value <= 1 ? value : undefined)
const flag = (value: unknown) => (typeof value === 'boolean' ? value : undefined)

function carriedOver(v1: Record<string, unknown>): Partial<SettingsSave> {
  const fields = {
    musicVolume: volume(v1.music),
    sfxVolume: volume(v1.sfx),
    reduceFlash: flag(v1.reduceFlash),
    screenShake: flag(v1.screenShake),
  }
  return Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined))
}

export function importV1Settings(storage: StorageAdapter, saves: SaveStore, touch: boolean): void {
  const { status, data } = saves.load('settings')
  if (status !== 'empty') return
  const carried = carriedOver(readV1Settings(storage))
  if (Object.keys(carried).length === 0) return
  saves.save('settings', { ...data, autoAim: touch, ...carried })
}

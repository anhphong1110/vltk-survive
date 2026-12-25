import { waveDef, type SceneId } from '../../data/waves'
import { ARENA, type Point } from '../../sim/arena'

export type Stage = number | 'practice'
export type SceneKey = 'day' | 'rain' | 'town' | 'snow'

const RAIN_STAGE = 5
const REGIONS: Record<SceneId, SceneKey> = { trucLam: 'day', coTran: 'town', tuyetSon: 'snow' }

export const BACKDROPS: Record<SceneKey, { image: string; base: string }> = {
  day: { image: 'stage/day.webp', base: '#8a8a62' },
  rain: { image: 'stage/night.webp', base: '#1c2a35' },
  town: { image: 'stage/town.webp', base: '#6d6256' },
  snow: { image: 'stage/snow.webp', base: '#41505e' },
}

export const DROPS = { rain: { full: 260, lean: 90 }, snow: { full: 180, lean: 60 } }

export function sceneKey(stage: Stage): SceneKey {
  if (stage === RAIN_STAGE) return 'rain'
  return stage === 'practice' ? 'day' : REGIONS[waveDef(stage).scene]
}

function drifting(i: number, time: number, speed: number, wind: number): Point {
  const x = (((i * 0.7548776) % 1) * ARENA.w - time * speed * wind) % ARENA.w
  return { x: (x + ARENA.w) % ARENA.w, y: (((i * 0.618034) % 1) * ARENA.h + time * speed) % ARENA.h }
}

export const rainDrop = (i: number, time: number): Point => drifting(i, time, 380 + (i % 5) * 30, 0.22)

export const snowFlake = (i: number, time: number): Point => drifting(i, time, 26 + (i % 4) * 9, 0.4)

export const snowRadius = (i: number) => 1 + (i % 3) * 0.3

import type { Point } from '../point.ts'

export type SceneKey = 'day' | 'night' | 'town' | 'snow'

export const BACKDROPS: Readonly<Record<SceneKey, string>> = {
  day: 'stage/day.webp',
  night: 'stage/night.webp',
  town: 'stage/town.webp',
  snow: 'stage/snow.webp',
}

export const BACKDROP_SIZE = { w: 1920, h: 1080 } as const

export const DROPS = { rain: { full: 260, lean: 90 }, snow: { full: 180, lean: 60 } }

export const DROPS_SPREAD = { w: 1920, h: 1080 } as const

export interface Area {
  w: number
  h: number
}

function drifting(i: number, time: number, speed: number, wind: number, { w, h }: Area): Point {
  const x = (((i * 0.7548776) % 1) * w - time * speed * wind) % w
  return { x: (x + w) % w, y: (((i * 0.618034) % 1) * h + time * speed) % h }
}

export const rainDrop = (i: number, time: number, area: Area): Point => drifting(i, time, 760 + (i % 5) * 60, 0.22, area)

export const snowFlake = (i: number, time: number, area: Area): Point => drifting(i, time, 52 + (i % 4) * 18, 0.4, area)

export const snowRadius = (i: number) => 2 + (i % 3) * 0.6

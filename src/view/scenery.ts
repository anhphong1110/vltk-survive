import type { Scene } from 'phaser'
import { BACKDROPS, DROPS, rainDrop, sceneKey, snowFlake, snowRadius, type SceneKey } from '../art/scenery/stage'
import { ARENA } from '../sim/arena'
import { createPainter, type Painter } from './painter'

export interface Scenery {
  show(wave: number, training: boolean, time: number, lean: boolean): void
}

const RAIN_COLOR = 0xafcde6
const SNOW_COLOR = 0xe8f0f6
const WEATHER_LIFT = 0.5

export function createScenery(scene: Scene, depth: number): Scenery {
  let shown: SceneKey | null = null
  const backdrop = scene.add.image(0, 0, BACKDROPS.day.image).setOrigin(0).setDepth(depth)
  const weather = createPainter(scene, depth + WEATHER_LIFT)

  return {
    show(wave, training, time, lean) {
      const key = sceneKey(training ? 'practice' : wave)
      if (key !== shown) {
        shown = key
        backdrop.setTexture(BACKDROPS[key].image).setDisplaySize(ARENA.w, ARENA.h)
      }
      weather.begin()
      if (key === 'rain') drawRain(weather, time, DROPS.rain[lean ? 'lean' : 'full'])
      if (key === 'snow') drawSnow(weather, time, DROPS.snow[lean ? 'lean' : 'full'])
      weather.end()
    },
  }
}

function drawRain(painter: Painter, time: number, drops: number): void {
  for (let i = 1; i <= drops; i++) {
    const { x, y } = rainDrop(i, time)
    painter.line({ x, y }, { x: x - 3, y: y + 11 }, 1, RAIN_COLOR, 0.34)
  }
}

function drawSnow(painter: Painter, time: number, flakes: number): void {
  for (let i = 1; i <= flakes; i++) {
    const { x, y } = snowFlake(i, time)
    painter.disc(x, y, snowRadius(i), SNOW_COLOR, 0.6)
  }
}

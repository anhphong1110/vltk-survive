import type { Raster } from './raster'

export interface SceneryArt {
  paint(width: number, height: number): Raster
}

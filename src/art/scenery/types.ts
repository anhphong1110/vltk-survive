import type { Pen } from '../pen'

export interface SceneryArt {
  paint(pen: Pen, width: number, height: number): void
}

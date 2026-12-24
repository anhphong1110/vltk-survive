import type { SceneId } from '../../data/waves'
import { TRUC_LAM } from './trucLam'
import type { SceneryArt } from './types'

export const SCENERY_ART: Partial<Record<SceneId, SceneryArt>> = {
  trucLam: TRUC_LAM,
}

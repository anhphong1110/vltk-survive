import type { SceneId } from '../../data/waves'
import { CO_TRAN } from './coTran'
import { TRUC_LAM } from './trucLam'
import { TUYET_SON } from './tuyetSon'
import type { SceneryArt } from './types'

export const SCENERY_ART: Record<SceneId, SceneryArt> = {
  trucLam: TRUC_LAM,
  coTran: CO_TRAN,
  tuyetSon: TUYET_SON,
}

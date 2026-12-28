import type { ZoneSceneId } from '../artGroups.ts'
import zones from '../zones/zones.json'
import type { Area } from './stage.ts'

export type PropRole = 'border' | 'filler' | 'landmark'

export interface ZoneProp {
  readonly file: string
  readonly width: number
  readonly height: number
  readonly role: PropRole
}

export interface ZoneScenery {
  readonly floor: string
  readonly border: string
  readonly baseColor: number
  readonly weather: 'rain' | 'snow' | null
  readonly props: readonly ZoneProp[]
}

export const FLOOR_TILE: Area = { w: 800, h: 552 }
export const BORDER_STRIP: Area = { w: 800, h: 200 }
export const PAINTED_PIXEL_SU = 0.5

const WEATHER: Partial<Record<ZoneSceneId, ZoneScenery['weather']>> = {
  trucLamDem: 'rain',
  tuyetSon: 'snow',
}

function sceneryOf(scene: ZoneSceneId): ZoneScenery {
  const { baseColor, props } = zones[scene]
  return {
    floor: `zones/${scene}/floor.webp`,
    border: `zones/${scene}/border.webp`,
    baseColor: Number.parseInt(baseColor.slice(1), 16),
    weather: WEATHER[scene] ?? null,
    props: props.map(({ file, size, role, displayLongEdge }) => {
      const scale = displayLongEdge / Math.max(...size)
      return {
        file: `zones/${scene}/${file}`,
        width: size[0]! * scale,
        height: size[1]! * scale,
        role: role as PropRole,
      }
    }),
  }
}

export const ZONE_SCENERY: Readonly<Record<ZoneSceneId, ZoneScenery>> = {
  trucLam: sceneryOf('trucLam'),
  trucLamDem: sceneryOf('trucLamDem'),
  coTran: sceneryOf('coTran'),
  tuyetSon: sceneryOf('tuyetSon'),
  maDien: sceneryOf('maDien'),
}

import { createRng, seedRngState } from '../../contracts/rng.ts'
import type { SimEvent } from '../../contracts/simEvents.ts'
import type { SkillId } from '../../contracts/skills.ts'

export interface ShakeOffset {
  x: number
  y: number
}

interface Blow {
  durationMs: number
  strengthSu: number
}

const HERO_STRUCK: Blow = { durationMs: 140, strengthSu: 9 }
const HEAVY_LANDING: Blow = { durationMs: 110, strengthSu: 3 }
const BOSS_TURNS: Blow = { durationMs: 260, strengthSu: 8 }

export const STRONGEST_SHAKE_SU = HERO_STRUCK.strengthSu

const HEAVY_SKILLS: ReadonlySet<SkillId> = new Set<SkillId>([
  'thienTeTanLoi',
  'nguLoiOanhDinh',
  'lietDiaChan',
  'loiTruongTran',
  'phuongHoangNietBan',
  'viemBocTram',
])

function blowOf(event: SimEvent): Blow | null {
  if (event.type === 'heroDamaged') return event.amount > 0 ? HERO_STRUCK : null
  if (event.type === 'bossPhaseChanged') return BOSS_TURNS
  if (event.type === 'skillStrikeLanded') return HEAVY_SKILLS.has(event.skillId) ? HEAVY_LANDING : null
  return null
}

export function createShake() {
  const rng = createRng(seedRngState(7, 'combat'))
  let blow: Blow | null = null
  let startMs = 0

  const strengthAt = (nowMs: number): number => {
    if (!blow) return 0
    const age = (nowMs - startMs) / blow.durationMs
    return age >= 0 && age < 1 ? blow.strengthSu * (1 - age) : 0
  }

  return {
    add(event: SimEvent, nowMs: number): void {
      const next = blowOf(event)
      if (!next || next.strengthSu < strengthAt(nowMs)) return
      blow = next
      startMs = nowMs
    },
    offset(nowMs: number, out: ShakeOffset): ShakeOffset {
      const strength = strengthAt(nowMs)
      const angle = strength > 0 ? rng.nextFloat() * 2 * Math.PI : 0
      out.x = Math.cos(angle) * strength
      out.y = Math.sin(angle) * strength
      return out
    },
  }
}

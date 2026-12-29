import type { ElementId } from '../../src/contracts/elements.ts'
import type { HostileKindId } from '../../src/contracts/enemies.ts'
import type { LegendaryEffectId, SetBonusId } from '../../src/contracts/gear.ts'
import {
  SKILL_VARIANT_LEVEL,
  type ActiveSkillId,
  type BuffSkillId,
  type LearnedActiveSkill,
  type SectId,
  type SkillVariantId,
} from '../../src/contracts/skills.ts'
import { ALL_SKILL_SPECS } from '../../src/data/skills/catalog.ts'
import type { EffectPlay } from './catalog.ts'

export interface Spot {
  readonly kind: HostileKindId
  readonly x: number
  readonly z: number
  readonly dies?: boolean
  readonly hp?: number
  readonly woundedTo?: number
}

export interface Script {
  readonly sect: SectId
  readonly actives: readonly LearnedActiveSkill[]
  readonly buffs: readonly BuffSkillId[]
  readonly legendaries: readonly LegendaryEffectId[]
  readonly sets: readonly SetBonusId[]
  readonly weapon: ElementId | null
  readonly critChance: number
  readonly lifeSteal: number
  readonly attack: 'none' | 'blow' | 'warning'
  readonly blowShare: number
  readonly healAfterSeconds: number
  readonly moves: 'stands' | 'dashes' | 'dodges' | 'circles'
  readonly spots: readonly Spot[]
}

export const ATTACKER = 'enemy:cuocPhi'
export const BOSS = 'traiChuHacLam'
const CHAIN_RING_SU = 150

const CROWD: readonly Spot[] = [
  { kind: ATTACKER, x: 70, z: 0 },
  { kind: 'enemy:noTruc', x: 120, z: 50 },
  { kind: 'enemy:hoaBinh', x: -80, z: 40 },
  { kind: 'enemy:noTruc', x: 10, z: -130 },
  { kind: 'enemy:hoaBinh', x: 190, z: -40 },
  { kind: 'enemy:noTruc', x: -180, z: -40 },
  { kind: 'enemy:hoaBinh', x: 40, z: 160 },
  { kind: 'enemy:noTruc', x: 270, z: 90 },
  { kind: 'enemy:hoaBinh', x: -270, z: 70 },
]

const RING: readonly Spot[] = CROWD.map(({ kind }, index) => {
  const angle = (index / CROWD.length) * 2 * Math.PI
  return { kind, x: Math.round(CHAIN_RING_SU * Math.cos(angle)), z: Math.round(CHAIN_RING_SU * Math.sin(angle)) }
})

const nearest = (change: Partial<Spot>): readonly Spot[] => [{ ...CROWD[0]!, ...change }, ...CROWD.slice(1)]

const pairThatDies = (hp: number): readonly Spot[] =>
  CROWD.map((spot, index) => (index < 2 ? { ...spot, dies: true, hp } : spot))

const ARROW_LINE: readonly Spot[] = [
  { kind: ATTACKER, x: 110, z: 0 },
  { kind: 'enemy:noTruc', x: 175, z: 0 },
  { kind: 'enemy:hoaBinh', x: 240, z: 0 },
  { kind: 'enemy:noTruc', x: 305, z: 0 },
  { kind: 'enemy:hoaBinh', x: 120, z: 90 },
  { kind: 'enemy:noTruc', x: 10, z: -150 },
  { kind: 'enemy:hoaBinh', x: -130, z: 50 },
  { kind: 'enemy:noTruc', x: -180, z: -60 },
  { kind: 'enemy:hoaBinh', x: 40, z: 170 },
]

const STORM_VICTIMS = pairThatDies(100)

const LOOK_SPOTS: Partial<Record<ActiveSkillId | SkillVariantId, readonly Spot[]>> = {
  lienLoi: RING,
  'lienLoi-b': CROWD,
  thienLoiVong: STORM_VICTIMS,
  'thienLoiVong-b': [...STORM_VICTIMS, { kind: BOSS, x: 60, z: -60 }],
  'thienTeTanLoi-b': nearest({ dies: true, hp: 1 }),
  viemBocTram: nearest({ dies: true, hp: 1 }),
  'viemBocTram-b': nearest({ woundedTo: 0.3 }),
  chuTuocAn: nearest({ dies: true, hp: 150 }),
  cuuDuongLienHoa: [...CROWD, { kind: BOSS, x: 100, z: -80 }],
  hoaTienLienChau: ARROW_LINE,
  phiDaoHoiToan: [...CROWD, { kind: 'enemy:hoaBinh', x: 295, z: 0 }],
  phuongHoangNietBan: [...nearest({ woundedTo: 0.25 }), { kind: 'enemy:hoaBinh', x: 95, z: -30, dies: true, hp: 1 }],
  hoaLienTram: nearest({ kind: 'enemy:thachMon' }),
}

const STARTER: Readonly<Record<SectId, ActiveSkillId>> = { huyenLoi: 'lienLoi', lietHoa: 'hoaTienLienChau' }

const plain = (skillId: ActiveSkillId): LearnedActiveSkill => ({ skillId, level: 1, variantId: null })

const BASE: Script = {
  sect: 'huyenLoi',
  actives: [plain('lienLoi')],
  buffs: [],
  legendaries: [],
  sets: [],
  weapon: null,
  critChance: 0,
  lifeSteal: 0,
  attack: 'none',
  blowShare: 0,
  healAfterSeconds: 0,
  moves: 'stands',
  spots: CROWD,
}

const BUFF_SCRIPTS: Partial<Record<BuffSkillId, Partial<Script>>> = {
  duongViemHoTam: { blowShare: 0.65, healAfterSeconds: 1.2 },
}

const LEGENDARY_SCRIPTS: Readonly<Record<LegendaryEffectId, Partial<Script>>> = {
  canLongVan: {},
  doanHonDao: { actives: [plain('thienTeTanLoi')], critChance: 1 },
  giapVayDong: { buffs: ['hoTheLoiCuong'], attack: 'blow', blowShare: 0.6 },
  huyetTamY: { lifeSteal: 0.3, attack: 'blow', blowShare: 0.4 },
  muLongHac: { moves: 'dashes', spots: [...CROWD, { kind: BOSS, x: 100, z: -80 }] },
  ungCuoiGio: { attack: 'warning', blowShare: 0.02, moves: 'dodges' },
  ngocBoiSongNgu: { actives: [plain('thienTeTanLoi')], buffs: ['danLoiQuyNguyen'] },
  voAnhQuan: { actives: [plain('thienTeTanLoi')] },
  hanBangLy: { moves: 'circles', spots: CROWD.map((spot) => ({ ...spot, dies: true, hp: 1 })) },
  amDuongBoi: { actives: [plain('lienLoi'), plain('thienTeTanLoi')], weapon: 'hoa' },
}

const SET_SCRIPTS: Readonly<Record<'thienLoi' | 'huyenVu', Partial<Script>>> = {
  thienLoi: { sets: ['thienLoi-2', 'thienLoi-4'] },
  huyenVu: { sets: ['huyenVu-2', 'huyenVu-4'], buffs: ['hoTheLoiCuong'], attack: 'blow', blowShare: 0.4 },
}

function skillScript(skillId: ActiveSkillId | BuffSkillId, variantId: SkillVariantId | null): Partial<Script> {
  const spec = ALL_SKILL_SPECS.find(({ id }) => id === skillId)!
  const { sect } = spec
  if (spec.kind === 'buff') {
    const actives = [plain(STARTER[sect])]
    return { sect, actives, buffs: [spec.id], attack: 'blow', blowShare: 0.05, ...BUFF_SCRIPTS[spec.id] }
  }
  const learned = variantId === null
    ? plain(spec.id)
    : { skillId: spec.id, level: SKILL_VARIANT_LEVEL, variantId } as const
  const spots = (variantId && LOOK_SPOTS[variantId]) ?? LOOK_SPOTS[spec.id] ?? CROWD
  return { sect, actives: [learned], spots }
}

export function scriptOf(play: EffectPlay): Script {
  if (play.kind === 'skill') return { ...BASE, ...skillScript(play.skillId, play.variantId) }
  if (play.kind === 'set') return { ...BASE, ...SET_SCRIPTS[play.setId] }
  return { ...BASE, ...LEGENDARY_SCRIPTS[play.effectId], legendaries: [play.effectId] }
}

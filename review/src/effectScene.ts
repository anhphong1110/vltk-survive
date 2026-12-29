import type { ElementId } from '../../src/contracts/elements.ts'
import type { HostileKindId } from '../../src/contracts/enemies.ts'
import type { LegendaryEffectId, SetBonusId } from '../../src/contracts/gear.ts'
import { seedRngState } from '../../src/contracts/rng.ts'
import type { SimEvent } from '../../src/contracts/simEvents.ts'
import {
  SKILL_VARIANT_LEVEL,
  type ActiveSkillId,
  type BuffSkillId,
  type LearnedActiveSkill,
  type SectId,
  type SkillVariantId,
} from '../../src/contracts/skills.ts'
import { ALL_ENEMIES } from '../../src/data/roster.ts'
import { ALL_SKILL_SPECS } from '../../src/data/skills/catalog.ts'
import type { RuntimeContext } from '../../src/sim/context.ts'
import {
  createBossRegistry,
  createEnemyRegistry,
  createFixtureSetup,
  createIdleInput,
  createSim,
  createSkillRegistry,
  FIXTURE_HERO,
  FIXTURE_STATS,
  registerHuyenLoiSkills,
  registerLietHoaSkills,
  type EnemyDefinition,
  type SimContent,
  type WorldSim,
} from '../../src/sim/index.ts'
import type { HeroBuild } from '../../src/shell/battleRenderer.ts'
import type { EffectPlay } from './catalog.ts'

interface Spot {
  readonly kind: HostileKindId
  readonly x: number
  readonly z: number
  readonly dies?: boolean
  readonly hp?: number
  readonly woundedTo?: number
}

interface Script {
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
  readonly moves: 'stands' | 'dashes' | 'dodges' | 'circles'
  readonly spots: readonly Spot[]
}

const ATTACKER = 'enemy:cuocPhi'
const BOSS = 'traiChuHacLam'
const UNKILLABLE_HP = 1e7
const HERO_HP = 1000
const LEASH_SU = 220
const DRIFT_SECONDS = 1
const ATTACK_SECONDS = 1.6
const WARNING_SECONDS = 0.8
const WARNING_RADIUS_SU = 60
const DODGE_SECONDS_LEFT = 0.12
const DASH_EVERY_TICKS = 90
const DASH_HELD_TICKS = 6
const CIRCLE_TICKS = 240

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

const FOE_ELEMENTS: Readonly<Record<string, ElementId>> = { 'enemy:noTruc': 'kim' }

const nearest = (change: Partial<Spot>): readonly Spot[] => [{ ...CROWD[0]!, ...change }, ...CROWD.slice(1)]

const SKILL_SPOTS: Partial<Record<ActiveSkillId, readonly Spot[]>> = {
  viemBocTram: nearest({ dies: true, hp: 1 }),
  chuTuocAn: nearest({ dies: true, hp: 150 }),
  cuuDuongLienHoa: [...CROWD, { kind: BOSS, x: 100, z: -80 }],
}

const EXECUTE_SPOTS = nearest({ woundedTo: 0.3 })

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
  moves: 'stands',
  spots: CROWD,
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
    return { sect, actives: [plain(STARTER[sect])], buffs: [spec.id], attack: 'blow', blowShare: 0.05 }
  }
  const learned = variantId === null
    ? plain(spec.id)
    : { skillId: spec.id, level: SKILL_VARIANT_LEVEL, variantId } as const
  const spots = variantId === 'viemBocTram-b' ? EXECUTE_SPOTS : SKILL_SPOTS[spec.id] ?? CROWD
  return { sect, actives: [learned], spots }
}

function scriptOf(play: EffectPlay): Script {
  if (play.kind === 'skill') return { ...BASE, ...skillScript(play.skillId, play.variantId) }
  if (play.kind === 'set') return { ...BASE, ...SET_SCRIPTS[play.setId] }
  return { ...BASE, ...LEGENDARY_SCRIPTS[play.effectId], legendaries: [play.effectId] }
}

function isTriggerOf(play: EffectPlay, event: SimEvent): boolean {
  if (play.kind === 'legendary') return event.type === 'legendaryTriggered' && event.effectId === play.effectId
  if (play.kind === 'set') return event.type === 'setTriggered' && event.setId === play.setId
  if (event.type === 'buffStarted') return event.skillId === play.skillId
  return event.type === 'skillPhaseStarted' && event.phase === 'active' && event.skillId === play.skillId
}

function standingFoe(kind: HostileKindId, script: Script): EnemyDefinition {
  const { radius, archetype } = ALL_ENEMIES.find(({ id }) => id === kind)!
  const attacks = kind === ATTACKER && script.attack !== 'none'
  return {
    id: kind as EnemyDefinition['id'],
    archetype,
    element: FOE_ELEMENTS[kind] ?? 'tho',
    radius,
    moveSpeed: 0,
    armor: 0,
    xpReward: 0,
    firstWave: 1,
    lastWave: 30,
    spawnWeight: 1,
    hpWeight: 1,
    behavior: {
      update(ctx, slot) {
        if (!attacks || ctx.enemies.attackCooldown[slot]! > 0) return
        ctx.enemies.attackCooldown[slot] = ATTACK_SECONDS
        const damage = ctx.hero.maxHp * script.blowShare
        if (script.attack === 'blow') {
          ctx.damageHero(damage, slot)
          return
        }
        const request = ctx.telegraphRequest
        request.x = ctx.hero.x
        request.z = ctx.hero.z
        request.facingRadians = 0
        request.shape = 'circle'
        request.extentA = WARNING_RADIUS_SU
        request.extentB = 0
        request.durationSeconds = WARNING_SECONDS
        request.damage = damage
        ctx.spawnTelegraph(slot)
      },
    },
  }
}

function contentFor(script: Script): SimContent {
  const enemies = createEnemyRegistry()
  for (const kind of new Set(script.spots.map(({ kind }) => kind))) {
    if (kind !== BOSS) enemies.register(standingFoe(kind, script))
  }
  return {
    skills: registerLietHoaSkills(registerHuyenLoiSkills(createSkillRegistry())),
    enemies,
    bosses: createBossRegistry().register({
      id: BOSS,
      element: 'tho',
      radius: 30,
      moveSpeed: 0,
      armor: 0,
      xpReward: 0,
      phaseThresholds: [],
      behavior: { update: () => {} },
    }),
  }
}

function createArena(script: Script): WorldSim {
  const hero = {
    ...FIXTURE_HERO,
    sectId: script.sect,
    hp: HERO_HP,
    activeSkills: script.actives,
    buffSkills: script.buffs.map((skillId) => ({ skillId, level: 1 as const })),
  }
  const setup = createFixtureSetup(1, seedRngState(1, 'combat'), hero)
  return createSim({
    ...setup,
    wave: { ...setup.wave, totalHp: UNKILLABLE_HP * script.spots.length },
    stats: { ...FIXTURE_STATS, maxHp: HERO_HP, critChance: script.critChance, lifeSteal: script.lifeSteal },
    legendaryEffectIds: [...script.legendaries],
    setBonusIds: [...script.sets],
    weaponElement: script.weapon,
  }, contentFor(script))
}

export interface FoeSpot {
  readonly kind: HostileKindId
  readonly x: number
  readonly z: number
}

export interface EffectScene {
  readonly sect: SectId
  readonly build: HeroBuild
  readonly sim: WorldSim
  readonly triggers: number
  foes(): readonly FoeSpot[]
  advance(seconds: number, onEvent: (event: SimEvent) => void): void
}

export function createEffectScene(play: EffectPlay): EffectScene {
  const script = scriptOf(play)
  const sim = createArena(script)
  const rt = (sim as unknown as { runtime: RuntimeContext }).runtime
  rt.spawnPlan.spawned = rt.spawnPlan.kinds.length
  const input = createIdleInput()
  let triggers = 0

  const spawn = (spot: Spot) => {
    const slot = rt.spawnEnemy(spot.kind, spot.x, spot.z)
    rt.enemies.maxHp[slot] = spot.hp ?? UNKILLABLE_HP
    rt.enemies.hp[slot] = rt.enemies.maxHp[slot]!
    return { spot, uid: rt.enemies.buffer.uid[slot]!, adrift: 0 }
  }

  let standing = script.spots.map(spawn)

  const slotOf = (uid: number) => {
    for (let slot = 0; slot < rt.enemies.count; slot += 1) {
      if (rt.enemies.buffer.uid[slot] === uid) return slot
    }
    return -1
  }

  const holdFoes = (seconds: number) => {
    standing = standing.map((foe) => {
      const slot = slotOf(foe.uid)
      if (slot < 0) return spawn(foe.spot)
      const { x, z, hpRatio } = rt.enemies.buffer
      if (!foe.spot.dies) {
        const ratio = foe.spot.woundedTo ?? 1
        rt.enemies.hp[slot] = rt.enemies.maxHp[slot]! * ratio
        hpRatio[slot] = ratio
      }
      const moved = x[slot] !== foe.spot.x || z[slot] !== foe.spot.z
      const adrift = moved ? foe.adrift + seconds : 0
      if (adrift < DRIFT_SECONDS) return { ...foe, adrift }
      x[slot] = foe.spot.x
      z[slot] = foe.spot.z
      return { ...foe, adrift: 0 }
    })
  }

  const holdHero = () => {
    const { hero } = rt.snapshot
    hero.hp = hero.maxHp
    if (Math.hypot(hero.x, hero.z) <= LEASH_SU) return
    hero.x = hero.previousX = 0
    hero.z = hero.previousZ = 0
  }

  const dodgeNow = () => {
    const { telegraphs } = rt
    for (let slot = 0; slot < telegraphs.count; slot += 1) {
      if (telegraphs.durationSeconds[slot]! - telegraphs.elapsedSeconds[slot]! <= DODGE_SECONDS_LEFT) return true
    }
    return false
  }

  const steer = () => {
    const { tick } = sim.snapshot
    input.buffSlot0 = script.buffs.length > 0
    if (script.moves === 'dodges') input.dash = dodgeNow()
    if (script.moves === 'dashes') {
      const dashing = tick % DASH_EVERY_TICKS < DASH_HELD_TICKS && tick >= DASH_EVERY_TICKS
      input.dash = dashing
      input.moveX = dashing ? (Math.floor(tick / DASH_EVERY_TICKS) % 2 === 0 ? 1 : -1) : 0
    }
    if (script.moves === 'circles') {
      const angle = (tick / CIRCLE_TICKS) * 2 * Math.PI
      input.moveX = Math.cos(angle)
      input.moveZ = Math.sin(angle)
    }
  }

  return {
    sect: script.sect,
    sim,
    build: {
      activeSkills: script.actives,
      buffSkills: script.buffs.map((skillId) => ({ skillId, level: 1 })),
      gear: { legendaryEffectIds: script.legendaries, weaponElement: script.weapon },
      manualIds: [],
    },
    get triggers() {
      return triggers
    },
    foes: () => standing.map(({ spot, uid }) => {
      const slot = slotOf(uid)
      return { kind: spot.kind, x: rt.enemies.buffer.x[slot]!, z: rt.enemies.buffer.z[slot]! }
    }),
    advance(seconds, onEvent) {
      holdHero()
      holdFoes(seconds)
      steer()
      sim.step(input, seconds)
      sim.drainEvents((event) => {
        if (isTriggerOf(play, event)) triggers += 1
        onEvent(event)
      })
      holdFoes(0)
    },
  }
}

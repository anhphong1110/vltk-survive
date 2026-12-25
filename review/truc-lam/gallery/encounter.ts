import { HOA_DANG, HOA_DANG_RING, isBoss, SONG_SU, TRAI_CHU, VO_DIEN, type RingStyle } from '../../../src/data/bosses'
import { ARCHER, BELL, DRUM, ENEMIES, LION, type EnemyKind } from '../../../src/data/enemies'
import { ELEMENTS, type Element } from '../../../src/data/types'
import { spawnMix, waveDef, type BossId } from '../../../src/data/waves'
import type { Point } from '../../../src/sim/arena'
import type { ActorKind } from '../foes'
import type { Shot, Warning } from '../hazards'
import { crowd, type Stage } from '../stage'
import { HOME } from '../player'

export interface Actor {
  kind: ActorKind
  twin: 0 | 1
  at: Point
  element?: Element
}

export interface Encounter {
  actors: Actor[]
  warnings: Warning[]
  shots: Shot[]
  auras: { at: Point; radius: number }[]
}

export type Aims = Map<number, { cycle: number; hero: Point }>
type Aim = (cycle: number) => Point

const PRACTICE_WAVE = 20
const ATTACKERS_SHOWN = 6
const BELL_PERIOD = 4
const BOSS_POSTS: Record<BossId, Point[]> = {
  traiChu: [{ x: 150, y: -60 }],
  hoaDangNuong: [{ x: 160, y: -40 }],
  songSu: [{ x: -170, y: -70 }, { x: 170, y: 50 }],
  voDienTongSu: [{ x: 150, y: -50 }],
}

const offset = (at: Point, angle: number, reach: number): Point =>
  ({ x: at.x + Math.cos(angle) * reach, y: at.y + Math.sin(angle) * reach })
const towards = (from: Point, to: Point) => Math.atan2(to.y - from.y, to.x - from.x)

function kindsFor(wave: number, count: number): EnemyKind[] {
  const mix = spawnMix(wave)
  const kinds = [...new Set(mix.map(entry => entry.kind))]
  const total = mix.reduce((sum, entry) => sum + entry.weight, 0)
  return Array.from({ length: count }, (_, i) => {
    if (i < kinds.length) return kinds[i]!
    let roll = ((i * 0.618034) % 1) * total
    return mix.find(entry => (roll -= entry.weight) < 0)!.kind
  })
}

export function population(stage: Stage, count: number): Actor[] {
  const wave = stage === 'practice' ? PRACTICE_WAVE : stage
  const spots = crowd(count)
  const enemies = kindsFor(wave, count).map((kind, i): Actor => ({ kind, twin: 0, at: spots[i]! }))
  const boss = stage === 'practice' ? null : waveDef(stage).boss
  if (!boss) return enemies
  const bosses = BOSS_POSTS[boss].map((post, i): Actor =>
    ({ kind: boss, twin: i as 0 | 1, at: { x: HOME.x + post.x, y: HOME.y + post.y } }))
  return [...enemies, ...bosses]
}

function ring(from: Point, aim: number, style: RingStyle, age: number): Shot[] {
  const step = (Math.PI * 2) / style.slots
  return Array.from({ length: style.slots - style.missing }, (_, i) => {
    const angle = aim + (i + (style.missing + 1) / 2) * step
    return { at: offset(from, angle, 20 + style.speed * age), angle, style: 'needle' }
  })
}

const circle = (at: Point, size: number, progress: number): Warning => ({ shape: 'circle', at, size, angle: 0, progress })
const line = (at: Point, angle: number, size: number, progress: number): Warning =>
  ({ shape: 'line', at, size, angle, progress })

function scatter(centre: Point, count: number, reach: number) {
  return Array.from({ length: count }, (_, i) => offset(centre, i * 2.399963, reach * Math.sqrt((i + 0.5) / count)))
}

function broodBoss(scene: Encounter, boss: Actor, time: number) {
  const age = time % TRAI_CHU.interval
  if (age >= TRAI_CHU.birthWarning) return
  for (let i = 0; i < TRAI_CHU.broodSize; i++) {
    const at = offset(boss.at, (i * Math.PI * 2) / TRAI_CHU.broodSize + Math.PI / 2, 60)
    scene.warnings.push(circle(at, ENEMIES.thoPhi.radius, age / TRAI_CHU.birthWarning))
  }
}

function aimer(aims: Aims, actor: number, hero: Point): Aim {
  return cycle => {
    const latched = aims.get(actor)
    if (latched?.cycle === cycle) return latched.hero
    const fresh = { cycle, hero: { ...hero } }
    aims.set(actor, fresh)
    return fresh.hero
  }
}

function lanternBoss(scene: Encounter, boss: Actor, time: number, aimed: Aim) {
  const cycle = Math.floor(time / HOA_DANG.interval)
  const swing = (((cycle + 1) * 0.618034) % 1) * 2 - 1
  const gapAt = towards(boss.at, aimed(cycle)) + swing * HOA_DANG_RING.aimSpread
  scene.shots.push(...ring(boss.at, gapAt, HOA_DANG_RING, time % HOA_DANG.interval))
}

function twinBoss(scene: Encounter, twin: Actor, time: number, aimed: Aim) {
  const age = (time % SONG_SU.period) - SONG_SU.gather
  if (age < 0) return
  const angle = towards(twin.at, aimed(Math.floor(time / SONG_SU.period)))
  if (age < SONG_SU.warning) {
    scene.warnings.push(line(twin.at, angle, SONG_SU.chargeLength, age / SONG_SU.warning))
  }
  const charged = (age - SONG_SU.warning) * SONG_SU.chargeSpeed
  if (charged > 0 && charged < SONG_SU.chargeLength) twin.at = offset(twin.at, angle, charged)
}

function masterBoss(scene: Encounter, master: Actor, time: number, aimed: Aim) {
  const turn = Math.floor(time / VO_DIEN.interval)
  const age = time - turn * VO_DIEN.interval
  const element = ELEMENTS[turn % ELEMENTS.length]!
  const hero = aimed(turn)
  const aim = towards(master.at, hero)
  const aroundHero = (count: number, reach: number) => [hero, ...scatter(hero, count - 1, reach)]
  master.element = element
  if (element === 'thuy') {
    scene.shots.push(...ring(master.at, aim, VO_DIEN.thuy, age))
    return
  }
  const { warning } = VO_DIEN[element]
  if (age >= warning) return
  const progress = age / warning
  if (element === 'kim') {
    const { lines, spread, length } = VO_DIEN.kim
    for (let i = 0; i < lines; i++) {
      scene.warnings.push(line(master.at, aim + (i - (lines - 1) / 2) * spread, length, progress))
    }
  } else if (element === 'moc') {
    const { fields, scatter: reach, size } = VO_DIEN.moc
    scene.warnings.push(...aroundHero(fields, reach).map(at => circle(at, size, progress)))
  } else if (element === 'hoa') {
    const { meteors, scatter: reach, size } = VO_DIEN.hoa
    scene.warnings.push(...aroundHero(meteors, reach).map(at => circle(at, size, progress)))
  } else scene.warnings.push(circle(master.at, VO_DIEN.tho.size, progress))
}

function enemyAttack(scene: Encounter, foe: Actor, nth: number, time: number, aimed: Aim) {
  if (foe.kind === 'moGo') scene.auras.push({ at: foe.at, radius: DRUM.reach })
  if (foe.kind === 'cungThu') {
    const clock = time + nth * 0.5
    const target = aimed(Math.floor(clock / ARCHER.interval))
    const angle = towards(foe.at, target)
    const flown = (clock % ARCHER.interval) * ARCHER.shotSpeed
    if (flown < Math.hypot(target.x - foe.at.x, target.y - foe.at.y)) {
      scene.shots.push({ at: offset(foe.at, angle, flown), angle, style: 'arrow' })
    }
  }
  if (nth >= ATTACKERS_SHOWN) return
  if (foe.kind === 'suTuDa') {
    const period = LION.warning + LION.cooldown
    const clock = time + nth * 1.3
    const age = clock % period
    if (age < LION.warning) {
      const angle = towards(foe.at, aimed(Math.floor(clock / period)))
      scene.warnings.push(line(foe.at, angle, LION.chargeLength, age / LION.warning))
    }
  }
  if (foe.kind === 'chuongNut') {
    const age = (time + nth * 1.7) % BELL_PERIOD
    if (age < BELL.warning) scene.warnings.push(circle(foe.at, BELL.blastRadius, age / BELL.warning))
  }
}

export function encounter(
  population: readonly Actor[],
  time: number,
  hero: Point,
  aims: Aims = new Map(),
): Encounter {
  const scene: Encounter = { actors: population.map(actor => ({ ...actor })), warnings: [], shots: [], auras: [] }
  const seen = new Map<ActorKind, number>()
  for (const [index, actor] of scene.actors.entries()) {
    const nth = seen.get(actor.kind) ?? 0
    seen.set(actor.kind, nth + 1)
    const aimed = aimer(aims, index, hero)
    if (!isBoss(actor.kind)) enemyAttack(scene, actor, nth, time, aimed)
    else if (actor.kind === 'traiChu') broodBoss(scene, actor, time)
    else if (actor.kind === 'hoaDangNuong') lanternBoss(scene, actor, time, aimed)
    else if (actor.kind === 'songSu') twinBoss(scene, actor, time, aimed)
    else masterBoss(scene, actor, time, aimed)
  }
  return scene
}

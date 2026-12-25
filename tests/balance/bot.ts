import { isBoss } from '../../src/data/bosses'
import { gearById, gearPrice } from '../../src/data/gear'
import { GEAR_SETS } from '../../src/data/gearSets'
import { SLOT_IDS, type SlotId } from '../../src/data/trees/types'
import type { ManualId } from '../../src/data/manuals'
import type { VariantId } from '../../src/data/variants'
import { rerollPrice } from '../../src/rules/shop'
import { learn } from '../../src/sim/arts'
import { buy, chooseManual, reroll, toggleLock, type Run } from '../../src/sim/run'
import { ARENA, circlesTouch, clamp, isInside, viewRect, type Point } from '../../src/sim/arena'
import { lineTouches } from '../../src/sim/telegraphs'
import type { Input, Telegraph, World } from '../../src/sim/world'
import type { SetId } from './play'

export type Lane = 'a' | 'b'

const AXES = [-1, 0, 1] as const
const MOVES = AXES.flatMap((x) => AXES.map((y) => ({ x, y })))
const HORIZONS = [0.12, 0.3, 0.5]
const DASH_REACH = 104
const COMFORT_GAP = 55
const BOSS_GAP = 25
const ENGAGE_GAP = 75
const WALL_MARGIN = 90
const BOSS_PULL = 60
const PREY_PULL = 200
const BUFF_RANGE = 150

interface Sight {
  enemies: World['enemies']
  births: World['births']
  shots: World['shots']
  areas: World['areas']
  telegraphs: Telegraph[]
  lure: Point | null
  lurePull: number
}

export function steer(world: World): Input {
  const sight = look(world)
  const { hero, build } = world
  const aim = sight.lure && { x: sight.lure.x, y: sight.lure.y }
  const pressed = world.enemies.some((enemy) => !enemy.dead && Math.hypot(enemy.x - hero.x, enemy.y - hero.y) <= BUFF_RANGE)
  const buffs = [pressed, pressed] as const
  let best: Input = { x: 0, y: 0, dash: false, aim, buffs }
  let bestDanger = Number.POSITIVE_INFINITY
  for (const { x, y } of MOVES) {
    const length = Math.hypot(x, y) || 1
    const danger = HORIZONS.reduce((total, seconds) => {
      const travel = (build.stats.speed * seconds) / length
      return total + dangerAt(sight, ahead(world, x * travel, y * travel), seconds)
    }, 0)
    if (danger < bestDanger) {
      bestDanger = danger
      best = { x, y, dash: false, aim, buffs }
    }
  }
  const moving = best.x !== 0 || best.y !== 0
  return { ...best, dash: moving && hero.dashCooldown === 0 && isCornered(world, sight) }
}

function look(world: World): Sight {
  const view = viewRect(world.hero)
  const seen = (point: Point) => isInside(view, point)
  const enemies = world.enemies.filter((enemy) => !enemy.dead && seen(enemy))
  const boss = world.enemies.find((enemy) => isBoss(enemy.kind))
  return {
    enemies,
    births: world.births.filter(seen),
    shots: world.shots.filter((shot) => shot.owner === 'enemy' && seen(shot)),
    areas: world.areas.filter((area) => area.owner === 'enemy'),
    telegraphs: world.telegraphs,
    lure: boss ?? nearestTo(world.hero, enemies),
    lurePull: boss ? BOSS_PULL : PREY_PULL,
  }
}

function nearestTo(from: Point, points: readonly Point[]): Point | null {
  let found: Point | null = null
  let gap = Number.POSITIVE_INFINITY
  for (const point of points) {
    const distance = Math.hypot(point.x - from.x, point.y - from.y)
    if (distance < gap) {
      gap = distance
      found = point
    }
  }
  return found
}

function ahead({ hero }: World, dx: number, dy: number): Point & { radius: number } {
  return {
    x: clamp(hero.x + dx, hero.radius, ARENA.w - hero.radius),
    y: clamp(hero.y + dy, hero.radius, ARENA.h - hero.radius),
    radius: hero.radius + 4,
  }
}

function dangerAt(sight: Sight, spot: Point & { radius: number }, seconds: number): number {
  let danger = wallDanger(spot)
  for (const enemy of sight.enemies) {
    const gap = Math.hypot(enemy.x - spot.x, enemy.y - spot.y) - enemy.radius - spot.radius
    const reach = (isBoss(enemy.kind) ? BOSS_GAP : COMFORT_GAP) + enemy.speed * seconds
    if (gap < reach) danger += ((reach - gap) / reach) ** 2 * 3
  }
  for (const birth of sight.births) {
    if (Math.hypot(birth.x - spot.x, birth.y - spot.y) < COMFORT_GAP) danger += 1
  }
  for (const shot of sight.shots) {
    const at = { x: shot.x + shot.vx * seconds, y: shot.y + shot.vy * seconds, radius: shot.radius + 8 }
    if (circlesTouch(at, spot)) danger += 6
  }
  for (const area of sight.areas) {
    if (circlesTouch(area, spot)) danger += 8
  }
  for (const telegraph of sight.telegraphs) {
    if (covers(telegraph, spot)) danger += 10 / (0.3 + Math.max(0, telegraph.remaining - seconds))
  }
  return danger + lureDanger(sight, spot)
}

function lureDanger({ lure, lurePull }: Sight, spot: Point): number {
  if (!lure) return 0
  const excess = Math.hypot(lure.x - spot.x, lure.y - spot.y) - ENGAGE_GAP
  return excess > 0 ? excess / lurePull : 0
}

function wallDanger({ x, y }: Point): number {
  const near = (distance: number) => (distance < WALL_MARGIN ? ((WALL_MARGIN - distance) / WALL_MARGIN) ** 2 : 0)
  return (near(x) + near(ARENA.w - x) + near(y) + near(ARENA.h - y)) * 2
}

function covers(telegraph: Telegraph, spot: Point & { radius: number }): boolean {
  if (telegraph.shape === 'line') return lineTouches(telegraph, spot, 0, telegraph.size)
  return circlesTouch({ x: telegraph.x, y: telegraph.y, radius: telegraph.size }, spot)
}

function isCornered(world: World, sight: Sight): boolean {
  const { hero } = world
  const here = ahead(world, 0, 0)
  const pressing = sight.enemies.filter(
    (enemy) => Math.hypot(enemy.x - hero.x, enemy.y - hero.y) < enemy.radius + hero.radius + DASH_REACH / 6,
  )
  const incoming = sight.shots.some((shot) =>
    circlesTouch({ x: shot.x + shot.vx * 0.12, y: shot.y + shot.vy * 0.12, radius: shot.radius }, here),
  )
  const striking = sight.telegraphs.some((telegraph) => telegraph.remaining < 0.2 && covers(telegraph, here))
  return incoming || striking || pressing.length >= 2
}

export function rest(run: Run, lane: Lane, hunt?: SetId): Run {
  let current = pickManual(run, lane)
  for (let next = study(current, lane); next; next = study(current, lane)) current = next
  return hunt ? huntSet(current, hunt) : shopUpgrades(current)
}

const MANUAL_WISHES: Record<Lane, ManualId[]> = {
  a: ['nguLoi', 'amDuong', 'thienNhan', 'phongLoiBo', 'vanQuan', 'diHoa', 'loiCuong', 'tuDien', 'thienUy', 'phuDan', 'duLuc', 'hanhVan'],
  b: ['diHoa', 'thienNhan', 'vanQuan', 'nguLoi', 'phongLoiBo', 'amDuong', 'tuDien', 'phuDan', 'thienUy', 'loiCuong', 'duLuc', 'hanhVan'],
}

function pickManual(run: Run, lane: Lane): Run {
  const wanted = MANUAL_WISHES[lane].find((id) => run.manualOffer.includes(id))
  return (wanted && chooseManual(run, wanted)) || run
}

function goalsOf(lane: Lane): [SlotId, number][] {
  const branch = lane === 'a' ? 'A' : 'B'
  return [
    ['root', 4],
    ['sharedBuff', 1],
    [`skill${branch}`, 4],
    [`buff${branch}`, 2],
    [`perk${branch}`, 2],
    ['ultimate', 1],
  ]
}

const PICKS: Record<Lane, Partial<Record<SlotId, VariantId>>> = {
  a: { root: 'lienHoan', skillA: 'dayRa', skillB: 'noPhu', ultimate: 'muaSet' },
  b: { root: 'loiAn', skillA: 'hutVao', skillB: 'buaBay', ultimate: 'truyKich' },
}

function learnFor(run: Run, lane: Lane, slot: SlotId): Run | null {
  return learn(run, slot) ?? learn(run, slot, PICKS[lane][slot])
}

function study(run: Run, lane: Lane): Run | null {
  const goal = goalsOf(lane).find(([slot, level]) => (run.learned[slot] ?? 0) < level)
  return goal ? learnFor(run, lane, goal[0]) : cheapest(run, lane)
}

function cheapest(run: Run, lane: Lane): Run | null {
  const options = SLOT_IDS.flatMap((slot) => learnFor(run, lane, slot) ?? [])
  return options.sort((a, b) => b.exp - a.exp)[0] ?? null
}

function shopUpgrades(run: Run, keep: ReadonlySet<string> = new Set()): Run {
  for (let current = run; ; ) {
    const next = purchase(current, keep)
    if (!next) return current
    current = next
  }
}

function purchase(run: Run, keep: ReadonlySet<string>): Run | null {
  const offers = [...(run.shop?.offers ?? []).entries()].sort(([, a], [, b]) => b.price - a.price)
  for (const [index, { gearId, price }] of offers) {
    const worn = run.worn[gearById(gearId).slot]
    const upgrade = !worn || (!keep.has(worn) && price > gearPrice(gearById(worn).rarity))
    const bought = upgrade ? buy(run, index) : null
    if (bought) return bought
  }
  return null
}

const REROLL_RESERVE = 180

function huntSet(run: Run, hunt: SetId): Run {
  const pieces = new Set(GEAR_SETS.find((set) => set.id === hunt)!.pieceIds)
  for (let current = claimPieces(run, pieces); ; current = claimPieces(current, pieces)) {
    const complete = [...pieces].every((id) => Object.values(current.worn).includes(id))
    const waiting = current.shop!.offers.some((offer) => offer.locked && !offer.sold)
    const spare = current.gold - rerollPrice(current.wave, current.shop!.rerolls)
    const next = !complete && !waiting && spare >= REROLL_RESERVE ? reroll(current) : null
    if (!next) return complete || !waiting ? shopUpgrades(current, pieces) : current
    current = next
  }
}

function claimPieces(run: Run, pieces: ReadonlySet<string>): Run {
  let current = run
  for (const [index, { gearId, sold }] of run.shop!.offers.entries()) {
    if (sold || !pieces.has(gearId)) continue
    current = buy(current, index) ?? (current.shop!.offers[index].locked ? current : toggleLock(current, index)!)
  }
  return current
}

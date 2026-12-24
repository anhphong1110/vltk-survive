import { describe, expect, test } from 'vitest'
import { CHUM_TO, SONG_SU } from '../../src/data/bosses'
import { BOSSES } from '../../src/sim/bosses'
import { spawnArea } from '../../src/sim/areas'
import { dragInward } from '../../src/sim/behaviors/pull'
import { damageEnemy, knockback } from '../../src/sim/combat'
import { spawnBoss, spawnEnemy, type Enemy } from '../../src/sim/enemies'
import { applyStatus } from '../../src/sim/statuses'
import { LINE_WIDTH, spawnTelegraph } from '../../src/sim/telegraphs'
import { ARENA, STEP, stepWorld, viewRect, waveDef, type SimEvent, type World } from '../../src/sim/world'
import { IDLE, quietWorld, run } from './setup'

const BOSS_WAVES = [5, 10, 15, 20]

function arena(wave: number): World {
  const world = quietWorld(wave)
  world.build.stats.armor = 0
  world.build.neigong = null
  return world
}

function immortal(wave: number): World {
  const world = arena(wave)
  world.hero.hp = world.hero.maxHp = Number.MAX_SAFE_INTEGER
  return world
}

const bossesOf = (world: World) => world.enemies.filter((enemy) => enemy.kind in BOSSES)
const bossOf = (world: World) => bossesOf(world)[0]
const kill = (world: World, enemy: Enemy) => damageEnemy(world, enemy, enemy.hp, false)
const lost = (world: World) => world.hero.maxHp - world.hero.hp

function watch(world: World, seconds: number, observe: () => void): void {
  for (let step = 0; step < Math.round(seconds / STEP); step++) {
    stepWorld(world, IDLE)
    observe()
  }
}

function strikeWithHeroArea(world: World, target: Enemy): void {
  spawnArea(world, { owner: 'hero', x: target.x, y: target.y, radius: 80, damage: 10, remaining: STEP, interval: 1 })
}

describe('boss xuất hiện', () => {
  test.each([
    [5, 'chumTo', 1],
    [10, 'hoaDangNuong', 1],
    [15, 'songSu', 2],
    [20, 'voDienTongSu', 1],
  ] as const)('màn %i có %s ngoài tầm nhìn ngay từ đầu', (wave, id, count) => {
    const world = arena(wave)
    const view = viewRect(world.hero)

    expect(bossesOf(world).map((boss) => boss.kind)).toEqual(Array(count).fill(id))
    for (const { x, y, radius } of bossesOf(world)) {
      const seen = x + radius > view.x && x - radius < view.x + view.w && y + radius > view.y && y - radius < view.y + view.h
      expect(seen).toBe(false)
      expect(radius).toBeGreaterThanOrEqual(24)
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThanOrEqual(ARENA.w)
      expect(y).toBeGreaterThanOrEqual(0)
      expect(y).toBeLessThanOrEqual(ARENA.h)
    }
  })

  test('boss vẫn xuất hiện khi sân đã đủ 300 quái, còn quái thường thì không', () => {
    const world = arena(1)
    while (spawnEnemy(world, 'chumTinh', 10, 10));

    expect(world.enemies).toHaveLength(300)
    expect(spawnEnemy(world, 'chumTinh', 10, 10)).toBeNull()
  })

  test('màn boss sinh quái thường chậm hơn', () => {
    expect(waveDef(5).spawnRate).toBeLessThan(waveDef(4).spawnRate / 2)
  })
})

describe('kết thúc màn boss', () => {
  test.each(BOSS_WAVES)('màn %i không tính giờ, boss chết mới qua', (wave) => {
    const world = immortal(wave)
    run(world, 90)
    expect(world.status).toBe('fighting')
    for (const boss of bossesOf(world)) kill(world, boss)
    stepWorld(world, IDLE)

    expect(world.status).toBe('cleared')
  })

  test('Song Sư chỉ cleared khi cả hai chết', () => {
    const world = arena(15)
    const [first, second] = bossesOf(world)
    kill(world, first)
    run(world, 0.1)
    expect(world.status).toBe('fighting')
    kill(world, second)
    stepWorld(world, IDLE)

    expect(world.status).toBe('cleared')
  })

  test.each(BOSS_WAVES)('màn %i: boss và nhân vật chết cùng bước thì cleared', (wave) => {
    const world = arena(wave)
    world.time = SONG_SU.period / 2
    world.hero.hp = 1
    const bosses = bossesOf(world)
    const last = bosses.pop()!
    for (const boss of bosses) kill(world, boss)
    stepWorld(world, IDLE)
    Object.assign(last, { x: world.hero.x, y: world.hero.y, hp: 1, contactCooldown: 0 })
    strikeWithHeroArea(world, last)
    stepWorld(world, IDLE)

    expect(world.events.map((event) => event.type)).toContain('heroHit')
    expect(last.dead).toBe(true)
    expect(world.status).toBe('cleared')
    expect(world.hero.hp).toBe(world.hero.maxHp)
  })

  test('một sư tử còn sống mà nhân vật chết thì thua', () => {
    const world = arena(15)
    world.time = SONG_SU.period / 2
    world.hero.hp = 1
    const [first, second] = bossesOf(world)
    Object.assign(second, { x: world.hero.x, y: world.hero.y, contactCooldown: 0 })
    first.hp = 1
    strikeWithHeroArea(world, first)
    Object.assign(first, { x: 0, y: 0 })
    stepWorld(world, IDLE)

    expect(world.status).toBe('dead')
  })

  test('boss chết thì không còn gì của nó treo trên sân', () => {
    const world = immortal(20)
    const boss = bossOf(world)
    run(world, 6)
    spawnTelegraph(world, { shape: 'circle', x: 0, y: 0, size: 40, duration: 1, damage: 5, attacker: boss })
    spawnArea(world, { owner: 'enemy', x: 0, y: 0, radius: 40, damage: 5, remaining: 3, interval: 0.5 })
    kill(world, boss)
    stepWorld(world, IDLE)

    expect(world.status).toBe('cleared')
    expect(world.telegraphs).toEqual([])
    expect(world.shots.filter((shot) => shot.owner === 'enemy')).toEqual([])
    expect(world.areas.filter((area) => area.owner === 'enemy')).toEqual([])
  })
})

describe('boss chịu hiệu ứng', () => {
  test.each(BOSS_WAVES)('màn %i: không bị đẩy lùi hay hút', (wave) => {
    const world = arena(wave)
    const boss = bossOf(world)
    const start = { x: boss.x, y: boss.y }
    world.grid.rebuild(world.enemies)
    knockback(world, boss)
    spawnArea(world, { owner: 'hero', x: boss.x + 30, y: boss.y, radius: 80, damage: 0, remaining: 1, interval: 1, pull: true })
    dragInward(world, world.areas[0])

    expect({ x: boss.x, y: boss.y }).toEqual(start)
  })

  test.each([
    [0.4, 0.7],
    [0.8, 0.7],
    [0.1, 0.9],
  ])('làm chậm %f chỉ còn tốc độ %f', (power, pace) => {
    const boss = bossOf(arena(5))
    applyStatus(boss, 'slow', power)

    expect(boss.slowFactor).toBeCloseTo(pace)
  })
})

describe('bạc trên màn boss', () => {
  function killAll(world: World, enemies: Enemy[]): void {
    world.coins.length = 0
    for (const enemy of enemies) kill(world, enemy)
  }

  function freshSpawns(world: World): Enemy[] {
    world.enemies = world.enemies.filter((enemy) => enemy.kind in BOSSES)
    const last = world.lastEnemyId
    world.spawnBudget = 8
    stepWorld(world, IDLE)
    return world.enemies.filter((enemy) => enemy.id > last && !(enemy.kind in BOSSES))
  }

  test('quái do boss gọi ra không rơi bạc', () => {
    const world = immortal(5)
    bossOf(world).attackIn = 0
    stepWorld(world, IDLE)
    run(world, CHUM_TO.birthWarning)
    const brood = world.enemies.filter((enemy) => enemy.kind === 'chumTinh')
    expect(brood.length).toBeGreaterThan(0)

    killAll(world, brood)

    expect(world.coins).toHaveLength(0)
  })

  test.each([
    [59, true],
    [61, false],
  ])('quái thường sinh ở giây %i của màn boss rơi bạc: %s', (time, pays) => {
    const world = immortal(5)
    world.time = time
    const spawned = freshSpawns(world)
    expect(spawned.length).toBeGreaterThan(0)

    killAll(world, spawned)

    expect(world.coins.length > 0).toBe(pays)
  })

  test('quái sinh trước giây 60 vẫn rơi bạc khi chết muộn', () => {
    const world = immortal(5)
    const spawned = freshSpawns(world)
    world.time = 90

    killAll(world, spawned)

    expect(world.coins).toHaveLength(spawned.length)
  })

  test('màn thường sau giây 60 vẫn rơi bạc', () => {
    const world = immortal(19)
    world.time = 61
    world.spawnBudget = 8
    stepWorld(world, IDLE)

    killAll(world, [...world.enemies])

    expect(world.coins.length).toBeGreaterThan(0)
  })

  test('boss vẫn rơi bạc của mình sau giây 60', () => {
    const world = immortal(5)
    world.time = 90
    const boss = bossOf(world)

    killAll(world, [boss])

    expect(world.coins.map((coin) => coin.value)).toEqual([BOSSES.chumTo.coins])
  })
})

describe('Chum Tổ', () => {
  const brood = (world: World) => world.enemies.filter((enemy) => enemy.kind === 'chumTinh')

  test('đẻ chum con, dừng ở 20 con, chết bớt thì đẻ bù', () => {
    const world = immortal(5)
    let most = 0
    run(world, 4)
    expect(brood(world).length).toBeGreaterThan(0)
    watch(world, 56, () => (most = Math.max(most, brood(world).length)))

    expect(most).toBe(20)
    for (const jar of brood(world).slice(0, 5)) kill(world, jar)
    run(world, 8)
    expect(brood(world)).toHaveLength(20)
  })

  test('dấu sinh hiện trước, chum con ra đúng chỗ đó sau', () => {
    const world = immortal(5)
    bossOf(world).attackIn = 0
    stepWorld(world, IDLE)
    const marks = world.births.map(({ x, y }) => ({ x, y }))

    expect(marks).toHaveLength(CHUM_TO.broodSize)
    expect(world.telegraphs).toHaveLength(0)
    run(world, CHUM_TO.birthWarning - STEP)
    expect(brood(world)).toHaveLength(0)

    stepWorld(world, IDLE)

    expect(world.births).toHaveLength(0)
    expect(brood(world)).toHaveLength(marks.length)
    expect(world.events.filter((event) => event.type === 'birth')).toHaveLength(marks.length)
    brood(world).forEach((jar, index) => expect(Math.hypot(jar.x - marks[index].x, jar.y - marks[index].y)).toBeLessThan(2))
  })

  test('chum đang chờ sinh cũng tính vào giới hạn 20', () => {
    const world = immortal(5)
    for (let step = 0; step < 15; step++) {
      bossOf(world).attackIn = 0
      stepWorld(world, IDLE)
    }

    expect(world.births).toHaveLength(CHUM_TO.broodLimit)
  })

  test('Chum Tổ chết thì chum đang chờ sinh bị huỷ', () => {
    const world = immortal(5)
    const parent = bossOf(world)
    spawnBoss(world, 'chumTo', 20, 20)
    parent.attackIn = 0
    stepWorld(world, IDLE)
    expect(world.births.length).toBeGreaterThan(0)

    kill(world, parent)
    run(world, 1)

    expect(world.status).toBe('fighting')
    expect(world.births).toHaveLength(0)
    expect(brood(world)).toHaveLength(0)
  })

  test('chum con không hiện đè lên người chơi', () => {
    const world = immortal(5)
    const boss = bossOf(world)
    Object.assign(boss, { x: world.hero.x + 40, y: world.hero.y, attackIn: 0 })
    stepWorld(world, IDLE)
    run(world, CHUM_TO.birthWarning)

    expect(brood(world).length).toBeGreaterThan(0)
    for (const jar of brood(world)) {
      expect(Math.hypot(jar.x - world.hero.x, jar.y - world.hero.y)).toBeGreaterThan(jar.radius + world.hero.radius + 20)
    }
  })
})

describe('Hoa Đăng Nương', () => {
  test('mọi vòng đạn đều hở ít nhất 40 px ở khoảng cách 120 px', () => {
    const world = immortal(10)
    const gaps = new Set<string>()
    let volleys = 0
    watch(world, 45, () => {
      const fresh = world.shots.filter((shot) => shot.owner === 'enemy' && shot.remaining > 4.45)
      if (fresh.length === 0 || fresh[0].remaining < 4.47) return
      volleys++
      const angles = fresh.map((shot) => Math.atan2(shot.vy, shot.vx)).sort((a, b) => a - b)
      const spans = angles.map((angle, index) => (angles[(index + 1) % angles.length] - angle + Math.PI * 2) % (Math.PI * 2))
      const widest = Math.max(...spans)
      gaps.add(angles[spans.indexOf(widest)].toFixed(2))

      expect(fresh.length).toBeGreaterThanOrEqual(12)
      expect(2 * 120 * Math.sin(widest / 2) - 2 * fresh[0].radius).toBeGreaterThanOrEqual(40)
    })

    expect(volleys).toBeGreaterThan(10)
    expect(gaps.size).toBeGreaterThan(3)
  })

  test('đạn trúng người chơi đứng yên ngoài khe hở', () => {
    const world = immortal(10)
    run(world, 30)

    expect(lost(world)).toBeGreaterThan(0)
  })
})

describe('Song Sư', () => {
  function ambush(heroX = ARENA.w / 2, heroY = ARENA.h / 2) {
    const world = immortal(15)
    Object.assign(world.hero, { x: heroX, y: heroY })
    watch(world, 3, () => undefined)
    return world
  }

  test('không trúng đòn nào trong lúc sư tử nhảy vào vị trí', () => {
    const world = immortal(15)
    let hits = 0
    watch(world, 30, () => {
      if (world.time % SONG_SU.period >= SONG_SU.gather - STEP) return
      hits += world.events.filter((event) => event.type === 'heroHit').length
    })

    expect(hits).toBe(0)
  })

  function warned(world: World) {
    for (let step = 0; step < 600 && world.telegraphs.length === 0; step++) stepWorld(world, IDLE)
    return world.telegraphs
  }

  test.each([
    ['giữa sân', 480, 270],
    ['góc sân', 20, 20],
    ['sát tường phải', 950, 270],
  ])('hai sư tử cùng báo hai đường húc chéo nhau qua người chơi ở %s', (_, x, y) => {
    const world = immortal(15)
    Object.assign(world.hero, { x, y })
    const lines = warned(world)

    expect(lines.map((line) => line.shape)).toEqual(['line', 'line'])
    expect(Math.abs(Math.sin(lines[0].angle - lines[1].angle))).toBeGreaterThan(0.5)
    for (const line of lines) {
      expect(line.total).toBeGreaterThanOrEqual(0.7)
      const bearing = Math.atan2(world.hero.y - line.y, world.hero.x - line.x)
      expect(Math.cos(bearing - line.angle)).toBeCloseTo(1)
      expect(line.size).toBeGreaterThan(Math.hypot(world.hero.x - line.x, world.hero.y - line.y))
    }
  })

  test('ở giữa sân hai đường đều chéo 45 độ', () => {
    for (const { angle } of warned(immortal(15))) {
      expect(Math.abs(Math.cos(angle))).toBeCloseTo(Math.SQRT1_2, 1)
    }
  })

  test('húc trúng người chơi đứng yên và lặp lại', () => {
    const world = ambush()
    const afterFirst = lost(world)
    run(world, 4.5)

    expect(afterFirst).toBeGreaterThan(0)
    expect(lost(world)).toBeGreaterThan(afterFirst)
  })

  test('còn một con thì vẫn húc, con chết mất đường báo', () => {
    const world = immortal(15)
    warned(world)
    const [first] = bossesOf(world)
    kill(world, first)
    stepWorld(world, IDLE)
    expect(world.telegraphs).toHaveLength(1)
    run(world, 2.5)

    expect(warned(world)).toHaveLength(1)
  })
})

describe('Vô Diện Tông Sư', () => {
  function signatures(seconds: number) {
    const world = immortal(20)
    const boss = bossOf(world)
    const seen = new Map<string, string>()
    let casts = boss.casts
    let before = new Set(world.telegraphs)
    watch(world, seconds, () => {
      const fresh = world.telegraphs.filter((telegraph) => !before.has(telegraph))
      before = new Set(world.telegraphs)
      if (boss.casts === casts) return
      casts = boss.casts
      const shots = world.shots.filter((shot) => shot.owner === 'enemy' && shot.remaining > 4.45)
      const shapes = fresh.map((t) => `${t.shape}:${t.size}:${t.linger ? 'linger' : 'once'}`)
      seen.set(boss.element, `${[...new Set(shapes)].join()}|${shots.length > 0 ? 'shots' : ''}`)
    })
    return seen
  }

  test('dùng đủ 5 hành trong 60 giây, mỗi hành một kiểu đòn khác nhau', () => {
    const seen = signatures(60)

    expect([...seen.keys()].sort()).toEqual(['hoa', 'kim', 'moc', 'tho', 'thuy'])
    expect(new Set(seen.values()).size).toBe(5)
    expect([...seen.values()]).not.toContain('|')
  })

  test('mọi vùng báo đều ít nhất 0,7 giây và có gây sát thương', () => {
    const world = immortal(20)
    watch(world, 20, () => {
      for (const telegraph of world.telegraphs) {
        expect(telegraph.total).toBeGreaterThanOrEqual(0.7)
        expect(telegraph.damage).toBeGreaterThan(0)
      }
    })

    expect(lost(world)).toBeGreaterThan(0)
  })

  test('vùng độc còn lại sau khi báo, và phản đòn trúng boss', () => {
    const world = immortal(20)
    world.build.neigong = 'phanDon'
    const boss = bossOf(world)
    Object.assign(boss, { casts: 1, attackIn: 0 })
    stepWorld(world, IDLE)
    boss.attackIn = 100
    const [warning] = world.telegraphs
    run(world, warning.total - 2 * STEP)
    expect(world.areas).toEqual([])
    run(world, 4 * STEP)

    const fields = world.areas.filter((area) => area.owner === 'enemy')
    expect(fields).toHaveLength(3)
    expect(fields[0]).toMatchObject({ x: warning.x, y: warning.y, radius: warning.size })
    expect(boss.hp).toBeLessThan(boss.maxHp)
    run(world, 4)
    expect(world.areas).toEqual([])
  })
})

describe('vùng báo', () => {
  function attacker() {
    const world = arena(1)
    const source = spawnEnemy(world, 'chumTinh', 0, 0)!
    source.speed = 0
    return { world, source }
  }

  test('từ chối báo trước ngắn hơn 0,7 giây', () => {
    const { world, source } = attacker()

    expect(() => spawnTelegraph(world, { shape: 'circle', x: 0, y: 0, size: 10, duration: 0.69, attacker: source })).toThrow()
  })

  test.each([
    [LINE_WIDTH / 2 + 9, true],
    [LINE_WIDTH / 2 + 11, false],
  ])('đường báo có sát thương: lệch %i px thì trúng: %s', (offset, hit) => {
    const { world, source } = attacker()
    const x = world.hero.x - 100
    const y = world.hero.y - offset
    spawnTelegraph(world, { shape: 'line', x, y, size: 200, duration: 0.8, damage: 20, attacker: source })
    const events: SimEvent[] = []
    watch(world, 0.75, () => events.push(...world.events))
    expect(lost(world)).toBe(0)
    watch(world, 0.1, () => events.push(...world.events))

    expect(lost(world) > 0).toBe(hit)
    expect(events.filter((event) => event.type === 'lineStrike')).toEqual([
      { type: 'lineStrike', x, y, angle: 0, length: 200 },
    ])
  })
})

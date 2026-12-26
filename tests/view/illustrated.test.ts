import type { Scene } from 'phaser'
import { describe, expect, test, vi } from 'vitest'
import frames from '../../public/assets/art/hero/frames.json'
import { BOOKS } from '../../src/art/effects/flipbook'
import { heroCell, HIP_ABOVE_CENTER, layers, staffTip, useHeroFrames, type Pose } from '../../src/art/figures/hero'
import { DIRS } from '../../src/art/figures/motion'
import { loadArt } from '../../src/art/load'
import { SCARF_COLORS } from '../../src/art/palette'
import { sceneKey } from '../../src/art/scenery/stage'
import { CHARACTERS } from '../../src/data/characters'
import { STAGE } from '../../src/data/stage'
import { ELEMENTS } from '../../src/data/types'
import type { ActorKind } from '../../src/sim/enemies'
import { spawnShot } from '../../src/sim/shots'
import { spawnTelegraph } from '../../src/sim/telegraphs'
import { stepWorld, type SimEvent, type World } from '../../src/sim/world'
import { drawEnemies } from '../../src/view/actors'
import { createBattleView } from '../../src/view/battleView'
import { COLORS } from '../../src/view/colors'
import { heroMotion } from '../../src/view/heroPose'
import { createScenery } from '../../src/view/scenery'
import { drawSkills } from '../../src/view/skills'
import { createSpellArt } from '../../src/view/spellArt'
import { bakeHero, enemyColumn, heroFigure, heroTier } from '../../src/view/sprites'
import { recordDraws } from '../art/recorder'
import { armedWorld, dummy } from '../sim/arena'
import { IDLE } from '../sim/setup'
import { layoutScene } from './layoutScene'
import { layersOf } from './spellLayers'

vi.mock('phaser', () => ({ BlendModes: { ADD: 1 } }))

useHeroFrames(frames)

const TRUONG_CO = CHARACTERS.find(({ id }) => id === 'truongCo')!
const isConLon = ({ texture }: Placed) => texture.startsWith('con-lon/')
const ROOT = '../../public/assets/art/'
const shipped = new Set(
  Object.keys(import.meta.glob('../../public/assets/art/**/*.{png,webp,json}')).map((path) => path.slice(ROOT.length)),
)
const sheets = import.meta.glob<string>('../../public/assets/art/stage/*.png', { query: '?inline', import: 'default', eager: true })
const KINDS: readonly ActorKind[] = [
  'thoPhi', 'soi', 'cungThu', 'suTuDa', 'chuongNut', 'moGo', 'traiChu', 'hoaDangNuong', 'songSu', 'voDienTongSu',
]

interface Placed {
  texture: string
  frame: string | number | undefined
  x: number
  y: number
  depth: number
  tint: number
  alpha: number
  visible: boolean
}

function recordingScene() {
  const images: Placed[] = []
  const { parts } = layoutScene()
  Object.assign(parts.add, {
    image: (x: number, y: number, texture: string) => {
      const placed: Placed = { texture, frame: undefined, x, y, depth: 0, tint: 0xffffff, alpha: 1, visible: true }
      images.push(placed)
      const image: unknown = new Proxy(placed, {
        get: (_target, property) => (first: never, second: never) => {
          if (property === 'setDepth') placed.depth = first
          if (property === 'setTexture') Object.assign(placed, { texture: first, frame: second })
          if (property === 'setPosition') Object.assign(placed, { x: first, y: second })
          if (property === 'setTint') placed.tint = first
          if (property === 'setAlpha') placed.alpha = first
          if (property === 'setVisible') placed.visible = first
          return image
        },
      })
      return image
    },
  })
  return { scene: parts as unknown as Scene, shown: () => images.filter(({ visible }) => visible) }
}

function battle() {
  const { scene, shown } = recordingScene()
  const view = createBattleView(scene, TRUONG_CO, { comfort: () => ({ reduceFlash: false, screenShake: false }) })
  return { view, shown }
}

test('chỉ ải 5 mưa, sân tập là ban ngày', () => {
  expect([sceneKey(5), sceneKey('practice'), sceneKey(6), sceneKey(7), sceneKey(8), sceneKey(15)]).toEqual([
    'rain', 'day', 'day', 'day', 'town', 'snow',
  ])
})

test('đổi ải thì đổi nền và mưa tắt theo, máy chậm thì ít mưa', () => {
  const { scene, shown } = recordingScene()
  const scenery = createScenery(scene, 0)
  const look = (wave: number, training: boolean, lean: boolean) => {
    scenery.show(wave, training, 1, lean)
    const images = shown()
    return {
      backdrop: images.find(({ texture }) => texture.startsWith('stage/'))!.texture,
      rain: images.filter(({ texture }) => texture === 'square').length,
    }
  }
  const rain = look(5, false, false)
  expect(rain.backdrop).toBe('stage/night.webp')
  const lean = look(5, false, true).rain
  expect(lean).toBeGreaterThan(0)
  expect(lean).toBeLessThan(rain.rain)
  expect(look(6, false, false)).toEqual({ backdrop: 'stage/day.webp', rain: 0 })
  expect(look(5, true, false)).toEqual({ backdrop: 'stage/day.webp', rain: 0 })
})

function sheetRows(key: string): number {
  const header = atob(sheets[ROOT + key].split(',')[1].slice(0, 32))
  const height = [20, 21, 22, 23].reduce((total, at) => total * 256 + header.charCodeAt(at), 0)
  return height / 160
}

describe('quái', () => {
  const drawOne = (kind: ActorKind, time: number, rank = 0, element = ELEMENTS[0]) => {
    const sprites: { key: string; frame: number; tint: number }[] = []
    const enemy = {
      kind, element, rank, id: 0, x: 0, y: 0, radius: 12, slowTime: 0, burnTime: 0, poisonStacks: 0, markTime: 0,
    }
    drawEnemies(
      {
        draw: () => {}, line: () => {}, disc: () => {}, ring: () => {}, begin: () => {}, end: () => {},
        sprite: (key, frame, _x, _y, options) => sprites.push({ key, frame: frame as number, tint: options?.tint ?? 0xffffff }),
      },
      { enemies: [enemy], hero: { x: 0, y: 0 }, time } as unknown as World,
    )
    return sprites
  }

  test.each(KINDS)('%s có 6 khung nằm trong tấm, khăn tô đúng màu hành', (kind) => {
    const seen = new Set<number>()
    for (let step = 0; step < 6; step++) {
      for (const element of ELEMENTS) {
        const [art, mask] = drawOne(kind, step / 10 + 0.01, 0, element)
        expect(mask.frame).toBe(art.frame)
        expect(mask.tint).toBe(Number.parseInt(SCARF_COLORS[element].slice(1), 16))
        expect(art.tint).toBe(0xffffff)
        for (const { key, frame } of [art, mask]) {
          expect(shipped, key).toContain(key)
          expect(Math.floor(frame / 6)).toBeLessThan(sheetRows(key))
        }
        seen.add(art.frame)
      }
    }
    expect(seen.size).toBe(6)
  })

  test('hai anh em Song Đao dùng hai hàng hình khác nhau', () => {
    expect(Math.floor(drawOne('songSu', 0, 1)[0].frame / 6)).not.toBe(Math.floor(drawOne('songSu', 0, 0)[0].frame / 6))
  })

  test('khung chạy lệch pha theo từng con', () => {
    expect(enemyColumn({ id: 2 }, 0)).not.toBe(enemyColumn({ id: 1 }, 0))
  })

  test('năm hành cho năm màu khăn, khác nhau ít nhất 60 khoảng cách RGB', () => {
    const colors = ELEMENTS.map((element) => [1, 3, 5].map((at) => Number.parseInt(SCARF_COLORS[element].slice(at, at + 2), 16)))
    for (const [index, color] of colors.entries()) {
      for (const other of colors.slice(index + 1)) {
        expect(Math.hypot(...color.map((value, channel) => value - other[channel]))).toBeGreaterThanOrEqual(60)
      }
    }
  })

  test('em Song Đao gục giữ đúng hình của mình', () => {
    const world = armedWorld({ character: 'truongCo', skills: [] })
    const twins = [dummy(world, 100, 0), dummy(world, -100, 0)]
    twins.forEach((twin, rank) => Object.assign(twin, { kind: 'songSu', rank }))
    const { view, shown } = battle()
    view.step(world)
    const [, fallen] = twins
    world.enemies = [twins[0]]
    world.events = [{ type: 'enemyDeath', x: fallen.x, y: fallen.y, kind: 'songSu', element: fallen.element }]
    view.step(world)
    world.enemies = []
    view.draw(world, null, false)
    const corpse = shown().find(({ texture }) => texture === 'stage/more.png')!
    expect(Math.floor((corpse.frame as number) / 6)).toBe(5)
  })
})

describe('Trương Cổ', () => {
  test('mọi nhân vật chơi được đều có hình', () => {
    for (const id of STAGE.characters) expect(() => heroFigure(id), id).not.toThrow()
  })

  test('tay không và ba bậc vũ khí dùng bốn hình cán trượng khác nhau', () => {
    const tiers = [{}, { weapon: 'canGoTao' }, { weapon: 'canSatNguoi' }, { weapon: 'canLongVan' }].map(heroTier)
    expect(tiers).toEqual([0, 1, 2, 3])
    const staffs = tiers.map((tier) => {
      const keys = layers({ aim: 2, step: null, motion: 'idle', seconds: 0, tier })
      const { sheet, x, y } = heroCell(keys.find((key) => key.startsWith('staff/'))!)!
      return `${sheet}:${x}:${y}`
    })
    expect(new Set(staffs).size).toBe(4)
  })
  test('8 hướng nhìn × 8 hướng bước: chạy sang đánh đủ lớp, chân giữ nhịp, hông nằm giữa ô', () => {
    for (const aim of DIRS) {
      for (const step of DIRS) {
        for (let index = 0; index < 8; index++) {
          const pose = { aim, step, tier: 3, seconds: (index + 0.5) / 14 } as const
          for (const motion of ['run', 'runCast', 'cast'] as const) {
            const keys = layers({ ...pose, motion })
            if (motion !== 'cast') expect(keys).toContain(`lower/${aim}/${step}/${index}`)
            for (const key of keys) {
              const cell = heroCell(key)
              expect(cell, key).toBeDefined()
              expect(cell!.hip.x, key).toBe(cell!.w / 2)
            }
          }
        }
      }
    }
  })

  test('vừa chạy vừa đánh trong 0,2 giây thì runCast, đứng yên thì cast', () => {
    const running = { dashing: false, moving: true }
    expect(heroMotion({ ...running, sinceCast: 0.19 })).toBe('runCast')
    expect(heroMotion({ ...running, sinceCast: 0.2 })).toBe('run')
    expect(heroMotion({ dashing: false, moving: false, sinceCast: 0 })).toBe('cast')
    expect(heroMotion({ dashing: true, moving: true, sinceCast: 0 })).toBe('dash')
    expect(heroMotion({ dashing: false, moving: false, sinceCast: 9 })).toBe('idle')
  })

  test('hình chân dung màn chọn nhân vật ghép đủ ba lớp vào khung idle-front/0', () => {
    const drawn: unknown[] = []
    const added: unknown[] = []
    const context = { drawImage: (...args: unknown[]) => drawn.push(args[0]) }
    bakeHero(
      {
        textures: {
          exists: () => false,
          get: (key: string) => ({ getSourceImage: () => key }),
          createCanvas: () => ({ context, add: (name: string) => added.push(name), refresh: () => {} }),
        },
      } as unknown as Scene,
      TRUONG_CO,
    )
    expect(drawn).toEqual(['hero/lower.png', 'hero/upper.png', 'hero/staff.png'])
    expect(added).toEqual(['idle-front/0'])
  })
})

function firstCast(skillId: string) {
  const world = armedWorld({ character: 'truongCo', skills: [[skillId, 1]] })
  const target = dummy(world, 120, 0)
  const { view, shown } = battle()
  for (let step = 0; step < 600; step++) {
    stepWorld(world, { ...IDLE, aim: { x: target.x, y: target.y } })
    view.step(world)
    if (world.events.some(({ type }) => type === 'cast')) return { world, view, shown }
  }
  throw new Error('không ra chiêu')
}

describe.each(['lienLoi', 'tranPhu', 'loiTrong', 'thienKiep'])('phép %s', (skillId) => {
  test('hào quang tụ quanh người, tia sét phát từ đầu trượng, cảnh báo nằm trên phép', () => {
    const { world, view, shown } = firstCast(skillId)
    spawnTelegraph(world, {
      shape: 'circle', x: world.hero.x, y: world.hero.y, size: 40, duration: 5, damage: 5, attacker: world.enemies[0],
    })
    view.draw(world, null, false)
    const spells = shown().filter(isConLon)
    const aura = spells.find(({ texture }) => texture === BOOKS.cast.key)!
    expect([aura.x, aura.y]).toEqual([world.hero.x, world.hero.y - HIP_ABOVE_CENTER])
    if (skillId === 'lienLoi') {
      const pose: Pose = { aim: 0, step: null, motion: 'cast', seconds: 0, tier: 0 }
      const tip = staffTip(pose, world.hero)
      const spark = spells.find(({ texture }) => texture === BOOKS.burst.key)!
      expect([spark.x, spark.y]).toEqual([tip.x, tip.y])
    }
    const warnings = shown().filter(({ tint, depth }) => tint === COLORS.danger && depth > 0)
    expect(warnings.length).toBeGreaterThan(0)
    expect(Math.min(...warnings.map(({ depth }) => depth))).toBeGreaterThan(Math.max(...spells.map(({ depth }) => depth)))
  })
})

test('vòng hộ thể đi theo nhân vật', () => {
  const spells = createSpellArt(heroFigure('truongCo'))
  spells.add({ type: 'buff', x: 0, y: 0, id: 'hoThanPhu' }, { x: 0, y: 0 }, { x: 0, y: 0 })
  spells.tick()
  const drawn = recordDraws((painter) => spells.draw(layersOf(painter), { x: 50, y: 0 }, false, false))
  expect(drawn.map(({ x }) => x)).toContain(50)
})

test('chiêu lặp của Song Đao Khuyết hiện sau đòn gốc một nhịp', () => {
  const cast: SimEvent = { type: 'cast', skillId: 'thienKiep', level: 1, x: 0, y: 0, radius: 60, points: [{ x: 80, y: 0 }] }
  const strikes = (events: SimEvent[], steps: number) => {
    const world = armedWorld({ character: 'truongCo', skills: [] })
    world.relics = ['songDaoKhuyet']
    const { view, shown } = battle()
    world.events = events
    view.step(world)
    world.events = []
    for (let step = 0; step < steps; step++) view.step(world)
    view.draw(world, null, false)
    return shown().filter(isConLon).length
  }
  expect(strikes([cast, cast], 0)).toBe(strikes([cast], 0))
  expect(strikes([cast, cast], 12)).toBeGreaterThan(strikes([cast], 12))
})

test('kim bảo vật là kim vàng mảnh theo hướng bay, không mang hình chiêu gốc', () => {
  const world = armedWorld({ character: 'truongCo', skills: [['lienLoi', 1]] })
  for (const skill of [world.skills[0], null]) {
    spawnShot(world, { owner: 'hero', x: 0, y: 0, vx: 240, vy: 0, radius: 5, damage: 1, remaining: 1, raw: true, skill })
  }
  const drawn = recordDraws((painter) => drawSkills(painter, world, false))
  expect(drawn.length).toBeGreaterThan(0)
  for (const one of drawn) {
    expect(one.shape).toBe('line')
    expect(one.height).toBeLessThanOrEqual(2)
    expect(one.ends![0].y).toBe(one.ends![1].y)
    expect((one.color >> 16) & 255).toBeGreaterThan(one.color & 255)
  }
})

test('mọi tấm hình nạp một lần theo BASE_URL và có sẵn trong game', () => {
  const load = { image: vi.fn(), spritesheet: vi.fn(), json: vi.fn() }
  loadArt({ load } as unknown as Scene)
  const calls = [...load.image.mock.calls, ...load.spritesheet.mock.calls, ...load.json.mock.calls]
  const urls = calls.map(([, url]) => url as string)
  expect(new Set(urls).size).toBe(urls.length)
  for (const url of urls) {
    const prefix = `${import.meta.env.BASE_URL}assets/art/`
    expect(url.startsWith(prefix), url).toBe(true)
    expect(shipped, url).toContain(url.slice(prefix.length))
  }
})

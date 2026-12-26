import { afterEach, describe, expect, it, vi } from 'vitest'
import { ringRadius } from '../../review/truc-lam/effects'
import { createComparisons } from '../../review/truc-lam/gallery/compare'
import { createShow } from '../../review/truc-lam/gallery/show'
import type { Config } from '../../review/truc-lam/gallery/store'
import { drawHero, type Pose } from '../../review/truc-lam/hero'
import { createState, HOME, simulate } from '../../review/truc-lam/player'
import type { Point } from '../../src/sim/arena'
import { chainBolts, galleryWith, IMAGES, motifsAt, recorder, stubDom } from './fakes'

const TICK = 1 / 60
const feet = (at: Point) => ({ x: at.x, y: at.y + 9 })
const chest = (at: Point) => ({ x: at.x, y: at.y - 20 })
const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const tipOf = (pose: Pose, at: Point) => drawHero(recorder().ctx, {}, pose, at)

function staged(config: Partial<Config>) {
  const gallery = galleryWith(config)
  const state = createState()
  state.loop = false
  state.travel = 0
  const show = createShow(state, gallery)
  show.moment()
  const walk = (seconds: number) => {
    for (let i = 0; i < Math.round(seconds / TICK); i++) simulate(state, TICK)
  }
  const painted = () => {
    const { ctx, calls } = recorder()
    const moment = show.moment()
    show.paint(ctx, gallery, moment, show.camera())
    return { calls, moment }
  }
  return { state, show, walk, painted }
}

afterEach(() => vi.unstubAllGlobals())

describe('điểm phát chiêu', () => {
  it('buff quanh người bám theo Trương Cổ đang đi, không nằm ở đầu trượng', () => {
    const cases = [
      { skill: 'tuLoi', motif: 'charge', above: 24 },
      { skill: 'hoThanPhu', motif: 'shield', above: 24 },
      { skill: 'trongTran', motif: 'drum', above: 62 },
      { skill: 'loiTrong', variant: 'hoThe', motif: 'shield', above: 24 },
    ] as const
    for (const { motif, above, ...config } of cases) {
      const { state, walk, painted } = staged(config)
      walk(0.4)
      const ground = feet(state.hero)
      expect(state.hero.x - HOME.x).toBeGreaterThan(30)
      expect(motifsAt(painted().calls, motif), config.skill).toEqual([{ x: ground.x, y: ground.y - above }])
    }
  })

  it('cuồng phong ở lại dưới chân lúc ra chiêu và chọn địch theo đúng tâm đó', () => {
    const { walk, painted } = staged({ skill: 'loiTrong', rank: 1, count: 300 })
    walk(0.2)
    const { calls, moment } = painted()
    expect(motifsAt(calls, 'wave')[0]).toEqual(feet(HOME))
    const inRange = moment.scene.actors.filter(a => gap(a.at, feet(HOME)) <= ringRadius(1))
    const hits = moment.effect.parts.filter(p => p.key === 'hit')
    expect(new Set(hits.map(p => p.to))).toEqual(new Set(inRange.map(a => a.at)))
  })

  it('Dư Âm lan từ chân Trương Cổ đang đi', () => {
    const { state, walk, painted } = staged({ skill: 'duAm' })
    walk(0.7)
    const centres = painted().calls.filter(c => c.name === 'arc').map(c => ({ x: c.args[0], y: c.args[1] }))
    expect(centres).toContainEqual(feet(state.hero))
  })

  it('Thiên Tế Tấn Lôi rời đầu trượng đang vẽ rồi nối ngực sang ngực', () => {
    const { state, walk, painted } = staged({ skill: 'lienLoi' })
    walk(0.2)
    const { calls, moment } = painted()
    const [first, second] = chainBolts(calls)
    const [a, b] = moment.effect.cue.targets
    expect(first!.from).toEqual(tipOf(moment.pose, state.hero))
    expect(second!.from).toEqual(chest(a!))
    expect(second!.length).toBeCloseTo(gap(chest(a!), chest(b!)))
  })

  it('bảng so sánh Thiên Tế Tấn Lôi cũng rời đầu trượng và nối ngực sang ngực', () => {
    const dom = stubDom()
    const host = dom.host()
    createComparisons(galleryWith(), dom.asElement(host))(0.19)
    const panes = host.all().filter(node => node.tag === 'canvas' && chainBolts(node.drawing.calls).length > 1)
    expect(panes).toHaveLength(4)
    const tip = tipOf({ aim: 0, step: null, motion: 'cast', seconds: 0.19, tier: 2 }, HOME)
    for (const pane of panes) {
      const [first, second] = chainBolts(pane.drawing.calls)
      expect(first!.from).toEqual(tip)
      expect(second!.from).toEqual(chest({ x: HOME.x + 80, y: HOME.y - 30 }))
    }
  })
})

describe('Song Đao lặp chiêu', () => {
  it('lặp cả lớp mặt đất, vẽ dưới chân quái', () => {
    const cases = [
      { skill: 'loiTrong', rank: 4 },
      { skill: 'tranPhu', rank: 4, variant: 'phongAn' },
      { skill: 'thienKiep', rank: 4, variant: 'loiTran' },
    ] as const
    for (const config of cases) {
      const { state, show, painted } = staged({ ...config, stage: 16 })
      const last = show.moment().effect.parts.find(p => p.key === 'zone' || p.key.startsWith('ring/'))!
      state.time = last.delay + last.length + 0.2
      const { calls } = painted()
      const figure = calls.findIndex(c => c.args[0] === IMAGES['stage/foes.png'])
      expect(motifsAt(calls.slice(0, figure), 'wave'), config.skill).toHaveLength(1)
    }
  })
})

import { VO_DIEN } from '../../data/bosses'
import { ELEMENTS, type Element } from '../../data/types'
import { ARENA, clamp, countdown, type Point } from '../arena'
import type { Enemy } from '../enemies'
import { keepDistance } from '../enemyBrains/movement'
import { spawnTelegraph } from '../telegraphs'
import type { World } from '../world'
import { fireRing } from './ring'

const ARTS: Record<Element, (world: World, master: Enemy) => void> = {
  kim(world, master) {
    const { lines, spread, length, warning, damage } = VO_DIEN.kim
    const toHero = Math.atan2(world.hero.y - master.y, world.hero.x - master.x)
    for (let index = 0; index < lines; index++) {
      spawnTelegraph(world, {
        shape: 'line',
        x: master.x,
        y: master.y,
        angle: toHero + (index - (lines - 1) / 2) * spread,
        size: length,
        duration: warning,
        damage,
        attacker: master,
      })
    }
  },
  moc(world, master) {
    const { fields, scatter, size, warning, damage, linger } = VO_DIEN.moc
    for (const { x, y } of aroundHero(world, fields, scatter)) {
      spawnTelegraph(world, { shape: 'circle', x, y, size, duration: warning, damage, linger, attacker: master })
    }
  },
  thuy(world, master) {
    fireRing(world, master, VO_DIEN.thuy)
  },
  hoa(world, master) {
    const { meteors, scatter, size, warning, damage } = VO_DIEN.hoa
    for (const { x, y } of aroundHero(world, meteors, scatter)) {
      spawnTelegraph(world, { shape: 'circle', x, y, size, duration: warning, damage, attacker: master })
    }
  },
  tho(world, master) {
    const { size, warning, damage } = VO_DIEN.tho
    spawnTelegraph(world, { shape: 'circle', x: master.x, y: master.y, size, duration: warning, damage, attacker: master })
  },
}

export function voDienTongSu(world: World, master: Enemy): void {
  keepDistance(world, master, VO_DIEN.nearest, VO_DIEN.farthest)
  master.attackIn = countdown(master.attackIn)
  if (master.attackIn > 0) return
  master.attackIn = VO_DIEN.interval
  master.element = ELEMENTS[master.casts++ % ELEMENTS.length]
  ARTS[master.element](world, master)
}

function aroundHero({ hero, rng }: World, count: number, scatter: number): Point[] {
  const nearby = Array.from({ length: count - 1 }, () => ({
    x: clamp(hero.x + (rng.next() * 2 - 1) * scatter, 0, ARENA.w),
    y: clamp(hero.y + (rng.next() * 2 - 1) * scatter, 0, ARENA.h),
  }))
  return [{ x: hero.x, y: hero.y }, ...nearby]
}

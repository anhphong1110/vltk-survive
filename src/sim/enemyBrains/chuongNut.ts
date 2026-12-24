import { BELL } from '../../data/enemies'
import type { Enemy } from '../enemies'
import { spawnTelegraph } from '../telegraphs'
import type { World } from '../world'

export function crackBell(world: World, enemy: Enemy): void {
  spawnTelegraph(world, {
    shape: 'circle',
    x: enemy.x,
    y: enemy.y,
    size: BELL.blastRadius,
    duration: BELL.warning,
    damage: BELL.blastDamage,
    attacker: enemy,
  })
}

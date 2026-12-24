import { STEP, type Point } from './arena'
import { releaseWhere } from './pool'
import type { World } from './world'

export interface Coin extends Point {
  value: number
  flying: boolean
  collected: boolean
}

const MAGNET_RADIUS = 60
const FLIGHT_SPEED = 420

export function dropCoins(world: World, x: number, y: number, value: number): void {
  if (value <= 0) return
  world.coins.push(world.pools.coins.take({ x, y, value, flying: false, collected: false }))
}

export function stepCoins(world: World): void {
  for (const coin of world.coins) stepCoin(world, coin)
  releaseWhere(world.coins, world.pools.coins, (coin) => coin.collected)
}

export function collectAllCoins(world: World): void {
  for (const coin of world.coins) world.collected += coin.value
  releaseWhere(world.coins, world.pools.coins, () => true)
}

function stepCoin(world: World, coin: Coin): void {
  const { hero } = world
  const distance = Math.hypot(hero.x - coin.x, hero.y - coin.y)
  coin.flying ||= distance <= MAGNET_RADIUS
  if (!coin.flying) return
  const flight = FLIGHT_SPEED * STEP
  if (distance <= hero.radius + flight) {
    coin.collected = true
    world.collected += coin.value
    world.events.push({ type: 'pickup', x: hero.x, y: hero.y, value: coin.value })
    return
  }
  coin.x += ((hero.x - coin.x) / distance) * flight
  coin.y += ((hero.y - coin.y) / distance) * flight
}

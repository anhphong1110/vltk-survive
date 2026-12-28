import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { setTimeout as sleep } from 'node:timers/promises'
import { launchChrome, openPage } from './chrome.mjs'
import { enterSandbox } from './game.mjs'
import { closeOnSignals, startDev } from './server.mjs'

const WINDOW = { width: 1920, height: 1080 }
const REAL_DENSITY = 0
const WAVES = [22, 29]
const CROWD = 36
const CROWD_WAIT_MS = 90_000
const UNKILLABLE_HP = 1e12
const MEASURE_MS = 20_000
const WARM_UP_MS = 3_000
const MIN_FPS = 58
const WINDOW_FLAGS = [
  `--window-size=${WINDOW.width},${WINDOW.height}`,
  '--window-position=0,0',
  '--disable-background-timer-throttling',
  '--disable-backgrounding-occluded-windows',
  '--disable-renderer-backgrounding',
]

const gpu = `(() => {
  const context = document.createElement('canvas').getContext('webgl2')
  return context.getParameter(context.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
})()`

const surface = `(() => {
  const { width, height } = document.querySelector('#app canvas')
  return { width, height, visibility: document.visibilityState }
})()`

const keepFoesAlive = `(() => {
  const { shell } = globalThis.__voNhan
  const refill = () => {
    const { enemies } = shell.session.sim.runtime
    enemies.hp.fill(${UNKILLABLE_HP}, 0, enemies.count)
    enemies.maxHp.fill(${UNKILLABLE_HP}, 0, enemies.count)
    requestAnimationFrame(refill)
  }
  refill()
})()`

const timeFrames = `(onFrame) => new Promise((done) => {
  const frameTimes = []
  let startMs
  let lastMs
  const finish = () => done(frameTimes)
  const frame = (nowMs) => {
    startMs ??= nowMs
    if (lastMs !== undefined) frameTimes.push(nowMs - lastMs)
    lastMs = nowMs
    onFrame()
    if (nowMs - startMs < ${MEASURE_MS}) requestAnimationFrame(frame)
    else finish()
  }
  requestAnimationFrame(frame)
  setTimeout(finish, ${MEASURE_MS * 2})
})`

const measureWaveFrames = `(async () => {
  const { shell } = globalThis.__voNhan
  const world = () => shell.session.sim.snapshot
  const startTick = world().tick
  let peakEnemies = 0
  const frameTimes = await (${timeFrames})(() => {
    peakEnemies = Math.max(peakEnemies, world().enemies.count)
  })
  return { frameTimes, peakEnemies, ticks: world().tick - startTick, phase: shell.session.phase }
})()`

const drawWorstCase = `(async () => {
  const { renderer } = globalThis.__voNhan
  const load = (path) => import(new URL(path, location.href).href)
  const { createWorstCaseWorld } = await load('/tests/unit/render.fixtures.ts')
  const { LEGENDARY_EFFECTS } = await load('/src/contracts/gear.ts')
  const { ENTITY_FLAGS } = await load('/src/contracts/snapshot.ts')
  const world = createWorstCaseWorld()
  const render = renderer.render.bind(renderer)
  const showEvent = renderer.showEvent.bind(renderer)
  renderer.applyMotionSettings({ graphicsQuality: 'high', reducedMotion: false })
  renderer.applyMotionSettings = renderer.showEvent = renderer.render = () => {}
  world.wave = 5
  world.hero.hp = world.hero.maxHp = 100
  render({ world, interpolation: 0.5 }, performance.now())

  const corner = renderer.camera.screenToGround(1, -1, { x: 0, z: 0 })
  const spread = (buffer) => {
    const columns = Math.ceil(Math.sqrt(buffer.count * 2))
    const rows = Math.ceil(buffer.count / columns)
    for (let index = 0; index < buffer.count; index++) {
      const x = (((index % columns) + 0.5) / columns * 2 - 1) * corner.x * 0.95
      const z = ((Math.floor(index / columns) + 0.5) / rows * 2 - 1) * corner.z * 0.95
      buffer.x[index] = x
      buffer.z[index] = z
      if (buffer.previousX) buffer.previousX[index] = x
      if (buffer.previousZ) buffer.previousZ[index] = z
    }
  }
  const { enemies, projectiles, telegraphs, fields, pickups } = world
  for (const buffer of [enemies, projectiles, telegraphs, fields, pickups]) spread(buffer)
  for (let slot = 0; slot < enemies.count; slot++) enemies.flags[slot] |= ENTITY_FLAGS.bleeding

  const build = {
    activeSkills: [],
    buffSkills: [{ skillId: 'hoTheLoiCuong', level: 1 }],
    gear: { legendaryEffectIds: LEGENDARY_EFFECTS, weaponElement: 'hoa' },
    manualIds: [],
  }
  const thunder = { type: 'skillStrikeLanded', skillId: 'thienTeTanLoi', x: 0, z: 0, radiusScale: 1 }
  const struck = (slot, critical) => ({
    type: 'enemyDamaged', enemyUid: enemies.uid[slot], x: enemies.x[slot], z: enemies.z[slot],
    amount: 10 + (world.tick % 90), element: 'tho', critical, skillId: 'lienLoi',
  })
  const wounded = { type: 'heroDamaged', amount: 7, absorbedByShield: 0, sourceUid: 1 }
  const healed = { type: 'heroHealed', amount: 3 }
  const proc = () => ({
    type: 'legendaryTriggered', effectId: LEGENDARY_EFFECTS[world.tick % LEGENDARY_EFFECTS.length],
    x: world.hero.x, z: world.hero.z,
  })
  const startMs = performance.now()
  const frame = (nowMs) => {
    world.tick++
    world.elapsedSeconds = Math.max(0, nowMs - startMs) / 1000
    world.hero.buffRemainingSeconds[0] = 60
    world.hero.shield = 40
    world.hero.previousX = world.hero.x
    world.hero.x = 120 * Math.sin(world.elapsedSeconds * 2)
    const hits = [1, 2, 3, 4, 5, 6].map((step) => struck((world.tick * 7 + step * 11) % enemies.count, step === 1))
    for (const event of [thunder, thunder, proc(), ...hits, wounded, healed]) {
      showEvent(event, world, build, nowMs, 'high')
    }
    render({ world, interpolation: 0.5 }, nowMs)
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
  return { enemies: enemies.count, projectiles: projectiles.count, fields: fields.count }
})()`

const readout = `(() => {
  const { drawCalls, activeInstances } = globalThis.__voNhan.renderer.perf.sample()
  return { drawCalls, images: activeInstances }
})()`

function keepDisplayAwake() {
  if (process.platform !== 'darwin') return () => {}
  const caffeinate = spawn('caffeinate', ['-d', '-u', '-t', '600'], { stdio: 'ignore' })
  return () => caffeinate.kill()
}

function summarise(frameTimes) {
  const total = frameTimes.reduce((sum, ms) => sum + ms, 0)
  assert.ok(total >= MEASURE_MS, `the window stalled: only ${(total / 1000).toFixed(1)} s of frames`)
  const sorted = frameTimes.toSorted((a, b) => a - b)
  return {
    fps: frameTimes.length / (total / 1000),
    p95Ms: sorted[Math.ceil(sorted.length * 0.95) - 1],
    frames: frameTimes.length,
    seconds: total / 1000,
  }
}

async function measureWave(page, wave) {
  await page.evaluate(`globalThis.__voNhan.sandbox.jumpToWave(${wave})`)
  const crowded = `globalThis.__voNhan.shell.session.sim.snapshot.enemies.count >= ${CROWD}`
  await page.waitFor(crowded, `${CROWD} foes on wave ${wave}`, CROWD_WAIT_MS)
  const { frameTimes, peakEnemies, ticks, phase } = await page.evaluate(measureWaveFrames)
  assert.equal(phase, 'fighting', `wave ${wave} ended while measuring`)
  return { ...summarise(frameTimes), detail: `peak ${peakEnemies} foes, ${ticks} ticks` }
}

async function measureWorstCase(page) {
  const counts = await page.evaluate(drawWorstCase)
  assert.deepEqual(counts, { enemies: 80, projectiles: 100, fields: 32 })
  await sleep(WARM_UP_MS)
  const frameTimes = await page.evaluate(`(${timeFrames})(() => {})`)
  const { drawCalls, images } = await page.evaluate(readout)
  return {
    ...summarise(frameTimes),
    detail: `80 foes, 100 shots, 32 fields, 140 effects, ${drawCalls} draw calls, ${images} images`,
  }
}

function report(name, { fps, p95Ms, frames, seconds, detail }) {
  const passed = fps >= MIN_FPS
  console.log(
    `${passed ? 'PASS' : 'FAIL'} ${name}: average ${fps.toFixed(1)} FPS, p95 frame ${p95Ms.toFixed(1)} ms, ` +
      `${detail}, ${frames} frames in ${seconds.toFixed(1)} s`,
  )
  return passed
}

async function run() {
  const closers = [keepDisplayAwake()]
  let failed = 0
  try {
    const dev = await startDev()
    closers.push(dev.close)
    const browser = await launchChrome(WINDOW_FLAGS, { headless: false })
    closers.push(browser.close)
    const page = await openPage(browser, { ...WINDOW, density: REAL_DENSITY })
    await enterSandbox(page, dev.url)
    await page.evaluate(keepFoesAlive)
    const renderer = await page.evaluate(gpu)
    assert.doesNotMatch(renderer, /swiftshader|llvmpipe|software/i)
    const { width, height, visibility } = await page.evaluate(surface)
    console.log(`GPU ${renderer}; canvas ${width}x${height}; page ${visibility}`)

    for (const wave of WAVES) {
      if (!report(`wave ${wave}`, await measureWave(page, wave))) failed++
    }
    if (!report('worst case', await measureWorstCase(page))) failed++
    assert.deepEqual(page.problems, [])
  } finally {
    for (const close of closers.reverse()) await close()
  }
  process.exitCode = failed ? 1 : 0
}

closeOnSignals()
await run()

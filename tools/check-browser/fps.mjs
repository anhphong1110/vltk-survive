import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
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

const measure = `new Promise((done) => {
  const { shell } = globalThis.__voNhan
  const world = () => shell.session.sim.snapshot
  const frameTimes = []
  const startTick = world().tick
  let peakEnemies = 0
  let startMs
  let lastMs
  const finish = () => done({ frameTimes, peakEnemies, ticks: world().tick - startTick, phase: shell.session.phase })
  const frame = (nowMs) => {
    startMs ??= nowMs
    if (lastMs !== undefined) frameTimes.push(nowMs - lastMs)
    lastMs = nowMs
    peakEnemies = Math.max(peakEnemies, world().enemies.count)
    if (nowMs - startMs < ${MEASURE_MS}) requestAnimationFrame(frame)
    else finish()
  }
  requestAnimationFrame(frame)
  setTimeout(finish, ${MEASURE_MS * 2})
})`

function keepDisplayAwake() {
  if (process.platform !== 'darwin') return () => {}
  const caffeinate = spawn('caffeinate', ['-d', '-u', '-t', '600'], { stdio: 'ignore' })
  return () => caffeinate.kill()
}

function summarise({ frameTimes, peakEnemies, ticks }) {
  const sorted = frameTimes.toSorted((a, b) => a - b)
  const seconds = frameTimes.reduce((total, ms) => total + ms, 0) / 1000
  return {
    fps: frameTimes.length / seconds,
    p95Ms: sorted[Math.ceil(sorted.length * 0.95) - 1],
    frames: frameTimes.length,
    seconds,
    peakEnemies,
    ticks,
  }
}

async function measureWave(page, wave) {
  await page.evaluate(`globalThis.__voNhan.sandbox.jumpToWave(${wave})`)
  const crowded = `globalThis.__voNhan.shell.session.sim.snapshot.enemies.count >= ${CROWD}`
  await page.waitFor(crowded, `${CROWD} foes on wave ${wave}`, CROWD_WAIT_MS)
  const raw = await page.evaluate(measure)
  assert.equal(raw.phase, 'fighting', `wave ${wave} ended while measuring`)
  assert.ok(raw.frameTimes.length > 1, 'the window drew no frames')
  return summarise(raw)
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
      const { fps, p95Ms, frames, seconds, peakEnemies, ticks } = await measureWave(page, wave)
      const passed = fps >= MIN_FPS
      if (!passed) failed++
      console.log(
        `${passed ? 'PASS' : 'FAIL'} wave ${wave}: average ${fps.toFixed(1)} FPS, p95 frame ${p95Ms.toFixed(1)} ms, ` +
          `peak ${peakEnemies} foes, ${frames} frames and ${ticks} ticks in ${seconds.toFixed(1)} s`,
      )
    }
    assert.deepEqual(page.problems, [])
  } finally {
    for (const close of closers.reverse()) await close()
  }
  process.exitCode = failed ? 1 : 0
}

closeOnSignals()
await run()

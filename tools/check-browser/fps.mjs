import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { launchChrome, openPage } from './chrome.mjs'
import { fpsFailures } from './fpsVerdict.mjs'
import { enterFireSect, enterSandbox } from './game.mjs'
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
const BLADES = 12
const PHASE_SECONDS = 2
const BUSY_EFFECTS = 100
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

const timeFrames = `(durationMs, onFrame) => new Promise((done) => {
  const frameTimes = []
  let startMs
  let lastMs
  const finish = () => done(frameTimes)
  const frame = (nowMs) => {
    startMs ??= nowMs
    if (lastMs !== undefined) frameTimes.push(nowMs - lastMs)
    lastMs = nowMs
    onFrame()
    if (nowMs - startMs < durationMs) requestAnimationFrame(frame)
    else finish()
  }
  requestAnimationFrame(frame)
  setTimeout(finish, durationMs * 2)
})`

const measureFrames = `async (warmUp, onFrame = () => {}) => {
  const { perf } = globalThis.__voNhan.renderer
  let leanFrames = 0
  const countLean = () => {
    if (perf.effectLoad.lean) leanFrames++
  }
  await warmUp(countLean)
  const effects = { min: Infinity, max: 0 }
  const flames = { min: Infinity, max: 0 }
  const widen = (range, value) => {
    range.min = Math.min(range.min, value)
    range.max = Math.max(range.max, value)
  }
  const frameTimes = await (${timeFrames})(${MEASURE_MS}, () => {
    onFrame()
    countLean()
    widen(effects, perf.effectLoad.effects)
    widen(flames, perf.effectLoad.flames)
  })
  return { frameTimes, leanFrames, effects, flames }
}`

const measureWaveFrames = (wave) => `(async () => {
  const { shell, sandbox } = globalThis.__voNhan
  const world = () => shell.session.sim.snapshot
  let startTick
  let peakEnemies = 0
  const untilCrowded = (onFrame) => new Promise((done, fail) => {
    const giveUpMs = performance.now() + ${CROWD_WAIT_MS}
    const frame = () => {
      onFrame()
      if (world().enemies.count >= ${CROWD}) {
        startTick = world().tick
        done()
      } else if (performance.now() > giveUpMs) fail(new Error('no crowd of ${CROWD} foes on wave ${wave}'))
      else requestAnimationFrame(frame)
    }
    sandbox.jumpToWave(${wave})
    requestAnimationFrame(frame)
  })
  const measured = await (${measureFrames})(untilCrowded, () => {
    peakEnemies = Math.max(peakEnemies, world().enemies.count)
  })
  return { ...measured, peakEnemies, ticks: world().tick - startTick, phase: shell.session.phase }
})()`

const measureWorstCaseFrames = `(${measureFrames})((onFrame) => (${timeFrames})(${WARM_UP_MS}, onFrame))`

const thunderScene = `{
  effectKinds: ['tranPhu', 'thienLoiVong', 'loiKiemTran'],
  fieldKind: (slot) => slot % 2,
  shotKind: undefined,
  bladeKind: () => 2,
  variants: ['lienLoi-a', 'tranPhu-a', 'thienLoiVong-b', 'loiKiemTran-b'],
  buffs: ['hoTheLoiCuong'],
  strikeSkill: 'thienTeTanLoi',
  rainSkill: undefined,
  foeFlags: (slot, flags) => flags.bleeding,
}`

const fireScene = `{
  effectKinds: ['hoaVuManThien', 'xichViemXung', 'phuongHoangNietBan', 'cuuDuongLienHoa', 'hoaTienLienChau', 'phiDaoHoiToan'],
  fieldKind: (slot) => (slot % 2 ? 1 + ((slot >> 1) % 3) : 0),
  shotKind: 4,
  bladeKind: (slot) => [3, 5, 1][(slot >> 1) % 3],
  variants: ['hoaTienLienChau-a', 'hoaVuManThien-a', 'chuTuocAn-b', 'cuuDuongLienHoa-a'],
  buffs: ['phanThanQuyet', 'duongViemHoTam'],
  strikeSkill: 'phuongHoangNietBan',
  rainSkill: 'hoaVuManThien',
  foeFlags: (slot, flags) => flags.burning | (slot % 4 ? 0 : flags.sealed),
}`

const drawWorstCase = (scene) => `(async () => {
  const scene = ${scene}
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
  world.effectKinds = scene.effectKinds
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
  for (let slot = 0; slot < enemies.count; slot++) enemies.flags[slot] |= scene.foeFlags(slot, ENTITY_FLAGS)
  for (let slot = 0; slot < fields.count; slot++) {
    fields.uid[slot] = slot + 1
    fields.kindIndex[slot] = scene.fieldKind(slot)
  }
  for (let slot = 0; slot < projectiles.count; slot++) {
    projectiles.uid[slot] = slot + 1
    if (projectiles.hostile[slot]) continue
    if (slot >= ${BLADES * 2}) {
      projectiles.kindIndex[slot] = scene.shotKind ?? projectiles.kindIndex[slot]
      continue
    }
    projectiles.passive[slot] = 1
    projectiles.kindIndex[slot] = scene.bladeKind(slot)
  }

  const learned = scene.variants
    .map((variantId) => ({ skillId: variantId.slice(0, -2), level: 4, variantId }))
  const build = {
    activeSkills: learned,
    buffSkills: scene.buffs.map((skillId) => ({ skillId, level: 1 })),
    gear: { legendaryEffectIds: LEGENDARY_EFFECTS, weaponElement: 'hoa' },
    manualIds: [],
  }
  const landed = (skillId, x, z) => ({ type: 'skillStrikeLanded', skillId, x, z, radiusScale: 1 })
  const strike = landed(scene.strikeSkill, 0, 0)
  if (scene.rainSkill) {
    for (let slot = 0; slot < fields.count; slot++) {
      if (scene.effectKinds[fields.kindIndex[slot]] !== scene.rainSkill) continue
      showEvent(landed(scene.rainSkill, fields.x[slot], fields.z[slot]), world, build, performance.now(), 'high')
    }
  }
  const struck = (slot, critical) => ({
    type: 'enemyDamaged', enemyUid: enemies.uid[slot], x: enemies.x[slot], z: enemies.z[slot],
    amount: 10 + (world.tick % 90), element: 'tho', critical,
    skillId: learned[(world.tick + slot) % learned.length].skillId,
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
    world.hero.buffRemainingSeconds.fill(60, 0, scene.buffs.length)
    world.hero.shield = 40
    world.hero.previousX = world.hero.x
    world.hero.x = 120 * Math.sin(world.elapsedSeconds * 2)
    const hits = [1, 2, 3, 4, 5, 6].map((step) => struck((world.tick * 7 + step * 11) % enemies.count, step === 1))
    const flooding = Math.floor(world.elapsedSeconds / ${PHASE_SECONDS}) % 2 === 0
    const { effects, flames } = renderer.perf.effectLoad
    const events = flooding || effects - flames < ${BUSY_EFFECTS} ? [strike, strike, proc(), ...hits, wounded, healed] : []
    for (const event of events) showEvent(event, world, build, nowMs, 'high')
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
  const { peakEnemies, ticks, phase, ...measured } = await page.evaluate(measureWaveFrames(wave))
  assert.equal(phase, 'fighting', `wave ${wave} ended while measuring`)
  return { ...measured, detail: `peak ${peakEnemies} foes, ${ticks} ticks` }
}

async function measureWorstCase(page, scene) {
  const counts = await page.evaluate(drawWorstCase(scene))
  assert.deepEqual(counts, { enemies: 80, projectiles: 100, fields: 32 })
  const measured = await page.evaluate(measureWorstCaseFrames)
  const { drawCalls, images } = await page.evaluate(readout)
  return {
    ...measured,
    detail: `80 foes, 100 shots, 32 fields, ${drawCalls} draw calls, ${images} images`,
  }
}

function report(name, { frameTimes, leanFrames, effects, flames, detail }, { needsFlames = false } = {}) {
  const { fps, p95Ms, frames, seconds } = summarise(frameTimes)
  const failures = fpsFailures({ fps, leanFrames, flames }, { minFps: MIN_FPS, needsFlames })
  console.log(
    `${failures.length ? 'FAIL' : 'PASS'} ${name}: average ${fps.toFixed(1)} FPS, p95 frame ${p95Ms.toFixed(1)} ms, ` +
      `${detail}, effects ${effects.min}-${effects.max}, flames ${flames.min}-${flames.max}, ` +
      `lean on ${leanFrames} frames, ${frames} frames in ${seconds.toFixed(1)} s` +
      (failures.length ? ` (${failures.join(', ')})` : ''),
  )
  return failures.length === 0
}

async function measureFireWorstCase(browser, url) {
  const page = await openPage(browser, { ...WINDOW, density: REAL_DENSITY })
  const warnings = []
  page.on('Runtime.consoleAPICalled', ({ type, args }) => {
    if (type === 'warning') warnings.push(args.map((arg) => arg.value).join(' '))
  })
  await enterFireSect(page, url)
  await page.evaluate('globalThis.__voNhan.sandbox.setGodMode(true)')
  const measured = await measureWorstCase(page, fireScene)
  assert.deepEqual(warnings.filter((warning) => warning.includes('frame')), [])
  assert.deepEqual(page.problems, [])
  return measured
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
    if (!report('worst case', await measureWorstCase(page, thunderScene), { needsFlames: true })) failed++
    assert.deepEqual(page.problems, [])
    await page.close()
    const fire = await measureFireWorstCase(browser, dev.url)
    if (!report('Liệt Hỏa worst case', fire, { needsFlames: true })) failed++
  } finally {
    for (const close of closers.reverse()) await close()
  }
  process.exitCode = failed ? 1 : 0
}

closeOnSignals()
await run()

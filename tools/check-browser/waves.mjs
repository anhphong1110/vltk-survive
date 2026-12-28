import assert from 'node:assert/strict'
import { setTimeout as sleep } from 'node:timers/promises'
import { launchChrome, openPage } from './chrome.mjs'
import { bootError, enterSandbox } from './game.mjs'
import { closeOnSignals, startDev } from './server.mjs'

const WAVE_MS = 3000
const RUNS = [
  ...Array.from({ length: 30 }, (_, index) => ['huyenLoi', index + 1]),
  ...[5, 15, 30].map((wave) => ['lietHoa', wave]),
]

const state = `(() => {
  const { shell, renderer } = globalThis.__voNhan
  const { sectId, wave, phase, sim } = shell.session
  return { sectId, wave, phase, tick: sim.snapshot.tick, sampledFrames: renderer.perf.sample().sampledFrames }
})()`

async function playWave(page, sectId, wave) {
  await page.evaluate(`(() => {
    const { sandbox, renderer } = globalThis.__voNhan
    sandbox.switchSect(${JSON.stringify(sectId)})
    sandbox.jumpToWave(${wave})
    renderer.perf.reset()
  })()`)
  const before = await page.evaluate(state)
  await sleep(WAVE_MS)
  const after = await page.evaluate(state)

  assert.deepEqual([after.sectId, after.wave, after.phase], [sectId, wave, 'fighting'])
  assert.ok(after.tick > before.tick, `tick stayed at ${after.tick}`)
  assert.ok(after.sampledFrames > 0, 'no frame was drawn')
  assert.equal(await page.evaluate(bootError), undefined)
  assert.deepEqual(page.problems.splice(0), [])
  return `${after.tick - before.tick} ticks, ${after.sampledFrames} frames`
}

async function run() {
  const closers = []
  let failed = 0
  try {
    const dev = await startDev()
    closers.push(dev.close)
    const browser = await launchChrome()
    closers.push(browser.close)
    const page = await openPage(browser)
    await enterSandbox(page, dev.url)
    assert.deepEqual(page.problems.splice(0), [])

    for (const [sectId, wave] of RUNS) {
      try {
        console.log(`PASS ${sectId} wave ${wave}: ${await playWave(page, sectId, wave)}`)
      } catch (error) {
        failed++
        console.log(`FAIL ${sectId} wave ${wave}\n${error.stack ?? error}`)
      }
    }
    console.log(`${RUNS.length - failed}/${RUNS.length} waves passed`)
  } finally {
    for (const close of closers.reverse()) await close()
  }
  process.exitCode = failed ? 1 : 0
}

closeOnSignals()
await run()

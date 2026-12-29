import assert from 'node:assert/strict'
import { setTimeout as sleep } from 'node:timers/promises'
import { openPage } from './chrome.mjs'
import {
  ART_WAIT_MS,
  DESKTOP,
  artFiles,
  artState,
  enterBattle,
  enterSandbox,
  hud,
  pressKey,
  worldTick,
  zoneArt,
} from './game.mjs'

async function hideAndShow(page) {
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: false })
  await page.evaluate(`
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' })
    document.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new Event('blur'))
  `)
  await sleep(500)
  await page.evaluate(`
    delete document.hidden
    delete document.visibilityState
    document.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new Event('focus'))
  `)
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true })
}

const activeImages = `globalThis.__voNhan.renderer.perf.sample().activeInstances`

export async function playDev(browser, url) {
  const page = await openPage(browser, DESKTOP)
  await page.goto(url)
  await page.waitFor('globalThis.__voNhan !== undefined', 'the dev handle')
  await enterBattle(page)
  await page.waitFor(`${artState} === 'ready'`, 'the art')

  await hideAndShow(page)
  await sleep(500)
  assert.equal(await page.evaluate('globalThis.__voNhan.renderer.host.loopRunning'), false, 'Phaser drives its own loop')
  await page.click('Tiếp tục')
  await sleep(1500)
  const before = await page.evaluate(worldTick)
  await sleep(1000)
  const ticks = (await page.evaluate(worldTick)) - before
  assert.ok(ticks > 0 && ticks <= 66, `world advanced ${ticks} ticks in one second`)

  await pressKey(page, 'KeyD', 'd', 1000)
  await sleep(200)
  assert.ok(await page.evaluate('globalThis.__voNhan.renderer.camera.centerX > 50'), 'the camera did not follow')
  const draws = await page.evaluate('globalThis.__voNhan.renderer.perf.sample().drawCalls')
  assert.ok(draws > 0, 'no draw call was counted')
  await page.waitFor(`${zoneArt('trucLam')} === true`, 'the Trúc Lâm art', ART_WAIT_MS)
  const dry = await page.evaluate(activeImages)
  assert.ok(dry >= 1, 'no ground is visible')
  for (const [wave, scene, weather] of [[5, 'trucLamDem', 'rain'], [16, 'tuyetSon', 'snow']]) {
    await page.evaluate(`globalThis.__voNhan.sandbox.jumpToWave(${wave})`)
    await page.waitFor(`${zoneArt(scene)} === true`, `the art of wave ${wave}`, ART_WAIT_MS)
    await page.waitFor(`${activeImages} > ${dry} + 20`, `${weather} on wave ${wave}`, 5000)
  }
  assert.deepEqual(page.problems, [])
  await page.close()
}

export async function playFireSect(browser, url) {
  const page = await openPage(browser, DESKTOP)
  const warnings = []
  page.on('Runtime.consoleAPICalled', ({ type, args }) => {
    if (type === 'warning') warnings.push(args.map((arg) => arg.value).join(' '))
  })
  const meta = { unlockedSects: ['huyenLoi', 'lietHoa'], unlockedRelics: [], highestBossWaveDefeated: 5 }
  await page.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `localStorage.setItem('vltk2.meta', ${JSON.stringify(JSON.stringify({ schemaVersion: 1, data: meta }))})`,
  })
  await page.goto(url)
  await page.waitFor('globalThis.__voNhan !== undefined', 'the dev handle')
  await page.click('Ván mới')
  await page.waitFor(
    `[...document.querySelectorAll('.sect-portrait img')].filter((img) => img.naturalWidth > 0).length === 2`,
    'both hero portraits',
    ART_WAIT_MS,
  )
  await page.evaluate(`[...document.querySelectorAll('.sect-card')]
    .find((card) => card.textContent.includes('Tô Yến')).click()`)
  await page.waitFor(hud, 'the battle HUD')
  await page.waitFor(`${artState} === 'ready'`, 'the art', ART_WAIT_MS)
  const addresses = (await artFiles('sect:lietHoa')).map((file) => new URL(`assets/art/${file}`, url).href)
  assert.deepEqual(addresses.filter((address) => page.responses.get(address) !== 200), [])
  const parts = await page.evaluate(`import('/src/art/figures/heroArt.ts').then(({ heroArt }) =>
    heroArt('lietHoa').parts({ aim: 2, step: null, motion: 'idle', seconds: 0, tier: 0 }).length)`)
  assert.equal(parts, 3, 'Tô Yến has no frames to draw')
  await pressKey(page, 'KeyD', 'd', 1000)
  assert.deepEqual(warnings.filter((warning) => warning.includes('frame')), [])
  assert.deepEqual(page.problems, [])
  await page.close()
}

export async function fetchArtOfAWave(browser, url) {
  const page = await openPage(browser, DESKTOP)
  await enterSandbox(page, url)
  const addresses = (await artFiles('zone:maDien')).map((file) => new URL(`assets/art/${file}`, url).href)
  assert.deepEqual(addresses.filter((address) => page.responses.has(address)), [], 'wave 1 asked for Ma Điện art')

  await page.evaluate('globalThis.__voNhan.sandbox.jumpToWave(24)')
  await pressKey(page, 'Escape', 'Escape', 50)
  await page.waitFor(`document.querySelector('.screen-pause') !== null`, 'the pause menu')
  await page.waitFor(`${zoneArt('maDien')} === true`, 'the Ma Điện art while paused', ART_WAIT_MS)
  assert.deepEqual(addresses.filter((address) => page.responses.get(address) !== 200), [])
  assert.deepEqual(page.problems, [])
  await page.close()
}

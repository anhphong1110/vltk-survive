import assert from 'node:assert/strict'
import { readFile, readdir, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { build, runnerImport } from 'vite'
import { launchChrome, openPage } from './chrome.mjs'
import { bootError, enterBattle, enterSandbox, hud } from './game.mjs'
import { checkMenuLayout, checkSkillTreeLayout } from './layout.mjs'
import { checkRunLayout } from './runLayout.mjs'
import { ROOT, closeOnSignals, keepingNodeEnv, startDev, startPreview } from './server.mjs'

const ART_ERROR = 'Không tải được hình của game. Hãy kiểm tra mạng rồi tải lại trang.'
const WEBGL_ERROR =
  'Trình duyệt này không bật WebGL nên game không vẽ được trận đánh. Hãy bật tăng tốc phần cứng hoặc dùng trình duyệt khác.'
const V1_SAVE = JSON.stringify({ version: 1, silver: 4321, note: 'Võ Nhân v1' })
const DESKTOP = { width: 1280, height: 720 }
const PHONE = { width: 360, height: 800, density: 3, touch: true }
const ART_WAIT_MS = 30_000
const ART_SILENCE_MS = 60_000
const SHORTENED_ART_SILENCE_MS = 3000
const LATE_ART = 'con-lon/pillar.webp'

async function artFiles(group = 'common') {
  const { module } = await runnerImport(join(ROOT, 'src/art/artGroups.ts'))
  return module.filesOf(group)
}

async function waitForArt(page, url) {
  const expected = (await artFiles()).map((file) => new URL(`assets/art/${file}`, url).href)
  const missing = () => expected.filter((address) => !page.responses.has(address))
  const deadline = Date.now() + ART_WAIT_MS
  while (missing().length > 0) {
    assert.ok(Date.now() < deadline, `art never arrived: ${missing().join(', ')}`)
    await sleep(100)
  }
  await page.waitFor(`${artLoading} === undefined`, 'the art to be ready', ART_WAIT_MS)
}

const canvasSize = (page) =>
  page.evaluate(`(() => {
    const canvas = document.querySelector('#app canvas')
    return [canvas.width, canvas.height, canvas.style.width, canvas.style.height]
  })()`)

async function expectCanvas(page, expected) {
  const matches = `JSON.stringify((() => {
    const canvas = document.querySelector('#app canvas')
    return [canvas.width, canvas.height, canvas.style.width, canvas.style.height]
  })()) === ${JSON.stringify(JSON.stringify(expected))}`
  await page.waitFor(matches, `canvas size ${expected}`, 5000).catch(async (error) => {
    assert.deepEqual(await canvasSize(page), expected, error.message)
  })
}

async function playBuild(browser, url, viewport, sizes) {
  const page = await openPage(browser, viewport)
  await page.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1')
      localStorage.setItem('docBoGiangHo', ${JSON.stringify(V1_SAVE)})
    }`,
  })
  await page.goto(url)
  await enterBattle(page)
  await waitForArt(page, url)

  assert.equal(await page.evaluate(hud), true, 'the battle HUD disappeared')
  assert.equal(await page.evaluate(bootError), undefined)
  const art = [...page.responses].filter(([address]) => address.includes('/assets/art/'))
  assert.ok(art.some(([address]) => address.endsWith('.webp')), 'no picture was requested')
  assert.deepEqual(art.filter(([, status]) => status !== 200), [], 'some art did not load')
  await expectCanvas(page, sizes.first)
  await page.resize(sizes.resizedTo)
  await expectCanvas(page, sizes.resized)
  assert.equal(await page.evaluate(`localStorage.getItem('docBoGiangHo')`), V1_SAVE, 'docBoGiangHo changed')
  assert.deepEqual(page.problems, [])
  await page.close()
}

const legendTrigger = `(() => {
  const list = document.createElement('ul')
  list.className = 'hud-legendaries'
  const item = document.createElement('li')
  item.className = 'triggered'
  list.append(item)
  const app = document.querySelector('.app-ui')
  app.append(list)
  const { animationName, boxShadow } = getComputedStyle(item)
  const staticRing = boxShadow.includes('0px 0px 0px 2px')
  const seen = { animationName, staticRing, reducedMotion: app.classList.contains('reduced-motion') }
  list.remove()
  return seen
})()`

async function carryOverV1Options(browser, url) {
  const page = await openPage(browser, DESKTOP)
  const v1 = JSON.stringify({ version: 3, settings: { music: 0.2, sfx: 0.4, reduceFlash: true, screenShake: false } })
  await page.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1')
      localStorage.setItem('docBoGiangHo', ${JSON.stringify(v1)})
    }`,
  })
  await page.goto(url)
  await page.click('Cài đặt')
  await page.waitFor(`document.querySelector('.screen-settings') !== null`, 'the settings screen')
  const shown = await page.evaluate(`[...document.querySelectorAll('.setting')].map((row) =>
    row.querySelector('input[type="checkbox"]')
      ? row.textContent + ': ' + row.querySelector('input').checked
      : row.querySelector('span').textContent)`)
  for (const expected of ['Nhạc 20%', 'Hiệu ứng âm thanh 40%', 'Rung màn: false', 'Giảm chớp sáng: true']) {
    assert.ok(shown.includes(expected), `${expected} missing from ${shown.join(', ')}`)
  }
  assert.equal(shown.indexOf('Giảm chớp sáng: true'), shown.indexOf('Giảm chuyển động: false') + 1)
  assert.deepEqual(await page.evaluate(legendTrigger), { animationName: 'none', staticRing: true, reducedMotion: false })
  await page.evaluate(`[...document.querySelectorAll('label.toggle')]
    .find((row) => row.textContent.includes('Giảm chớp sáng')).click()`)
  await page.waitFor(
    `JSON.parse(localStorage.getItem('vltk2.settings')).data.reduceFlash === false`,
    'the turned off flash setting to be saved',
  )
  assert.deepEqual(await page.evaluate(legendTrigger), { animationName: 'legend-flash', staticRing: false, reducedMotion: false })
  assert.equal(await page.evaluate(`localStorage.getItem('docBoGiangHo')`), v1, 'docBoGiangHo changed')
  assert.deepEqual(page.problems, [])
  await page.close()
}

const pressKey = async (page, code, key, holdMs) => {
  const event = { code, key, windowsVirtualKeyCode: key.toUpperCase().charCodeAt(0) }
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', ...event })
  await sleep(holdMs)
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...event })
}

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

const worldTick = `globalThis.__voNhan.shell.session.sim.snapshot.tick`
const activeImages = `globalThis.__voNhan.renderer.perf.sample().activeInstances`
const artState = `globalThis.__voNhan?.renderer.artState`
const artLoading = `document.querySelector('.art-loading')?.textContent`
const artMissing = `document.querySelector('.art-missing')?.textContent`
const zoneArt = (scene) => `globalThis.__voNhan.renderer.host.art.has('zone:${scene}')`

async function playDev(browser, url) {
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

const expectedArtFailure = (problem) =>
  problem.startsWith('network: Failed to load resource') || problem.includes('Failed to process file')

const assertOnlyArtFailures = (page) =>
  assert.deepEqual(page.problems.filter((problem) => !expectedArtFailure(problem)), [])

const fulfillWithGarbage = (page, requestId) =>
  page.send('Fetch.fulfillRequest', {
    requestId,
    responseCode: 200,
    responseHeaders: [{ name: 'Content-Type', value: 'image/webp' }],
    body: Buffer.from('not an image').toString('base64'),
  })

async function expectOnlyReload(page) {
  await page.waitFor(`document.activeElement?.textContent === 'Tải lại trang'`, 'the focused reload button')
  assert.equal(await page.evaluate(bootError), ART_ERROR)
  await page.waitFor(`document.querySelectorAll('.boot-error').length === 1`, 'a single art notice', 2000)
}

async function expectPauseReachable(page) {
  const uncovered = await page.evaluate(`(() => {
    const button = document.querySelector('.hud button[aria-label="Tạm dừng"]')
    const { x, y, width, height } = button.getBoundingClientRect()
    return button.contains(document.elementFromPoint(x + width / 2, y + height / 2))
  })()`)
  assert.ok(uncovered, 'the art error covers the pause button')
  await pressKey(page, 'Escape', 'Escape', 50)
  await page.waitFor(`document.querySelector('.screen-pause') !== null`, 'the pause menu')
  await page.click('Tiếp tục')
}

async function expectBattleToStart(page) {
  await page.waitFor(`${artState} === 'ready'`, 'the art', ART_WAIT_MS)
  const before = await page.evaluate(worldTick)
  await sleep(1000)
  const ticks = (await page.evaluate(worldTick)) - before
  assert.ok(before <= 10, `the battle caught up ${before} ticks when the art arrived`)
  assert.ok(ticks > 0 && ticks <= 66, `world advanced ${ticks} ticks in one second`)
  assert.equal(await page.evaluate(artLoading), undefined)
  assert.equal(await page.evaluate(bootError), undefined)
}

async function playWithoutImages(browser, url) {
  const page = await openPage(browser, DESKTOP)
  await page.send('Network.setBlockedURLs', { urls: ['*.png'] })
  await page.goto(url)
  await page.waitFor(`${bootError} === ${JSON.stringify(ART_ERROR)}`, 'the art error')
  await page.click('Đóng')
  await page.waitFor(`${bootError} === undefined`, 'the art error to be dismissed')
  await enterBattle(page)
  await expectOnlyReload(page)
  await expectPauseReachable(page)
  await expectOnlyReload(page)
  await sleep(1000)
  assert.equal(await page.evaluate(worldTick), 0, 'battle time passed without art')

  await page.send('Network.setBlockedURLs', { urls: [] })
  await page.evaluate('localStorage.clear()')
  await page.click('Tải lại trang')
  await page.waitFor(`${artState} === 'ready'`, 'the art after reloading', ART_WAIT_MS)
  await enterBattle(page)
  await expectBattleToStart(page)
  assertOnlyArtFailures(page)
  await page.close()
}

async function playWithLateImage(browser, url) {
  const page = await openPage(browser, DESKTOP)
  const requests = []
  page.on('Fetch.requestPaused', ({ requestId }) => requests.push(requestId))
  await page.send('Fetch.enable', { patterns: [{ urlPattern: `*${LATE_ART}` }] })
  const request = async (attempt) => {
    const deadline = Date.now() + ART_WAIT_MS
    while (requests.length < attempt) {
      assert.ok(Date.now() < deadline, `no attempt ${attempt} at the late picture`)
      await sleep(100)
    }
    return requests[attempt - 1]
  }
  const expectHeld = async () => {
    await page.waitFor(`${artLoading} === 'Đang tải hình…'`, 'the loading notice')
    await sleep(1000)
    assert.equal(await page.evaluate(worldTick), 0, 'battle time passed without art')
  }

  await page.goto(url)
  await page.waitFor('globalThis.__voNhan !== undefined', 'the dev handle')
  assert.equal(await page.evaluate(artLoading), undefined, 'the loading notice covers the menu')
  await enterBattle(page)
  await expectHeld()
  await fulfillWithGarbage(page, await request(1))
  const retry = await request(2)
  await expectHeld()
  await page.send('Fetch.continueRequest', { requestId: retry })
  await expectBattleToStart(page)
  assert.equal(requests.length, 2)
  assertOnlyArtFailures(page)
  await page.close()
}

async function playWithBrokenImage(browser, url) {
  const page = await openPage(browser, DESKTOP)
  let attempts = 0
  page.on('Fetch.requestPaused', ({ requestId }) => {
    attempts++
    void fulfillWithGarbage(page, requestId)
  })
  await page.send('Fetch.enable', { patterns: [{ urlPattern: `*${LATE_ART}` }] })
  await page.goto(url)
  await page.waitFor(`${bootError} === ${JSON.stringify(ART_ERROR)}`, 'the art error')
  await enterBattle(page)
  await expectOnlyReload(page)
  assert.equal(attempts, 2, 'the failed file was not retried exactly once')
  assertOnlyArtFailures(page)
  await page.close()
}

const shortenArtSilence = (page) =>
  page.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `const { set } = Object.getOwnPropertyDescriptor(XMLHttpRequest.prototype, 'timeout')
    Object.defineProperty(XMLHttpRequest.prototype, 'timeout', {
      set(ms) { set.call(this, ms && ms - ${ART_SILENCE_MS - SHORTENED_ART_SILENCE_MS}) },
    })`,
  })

const trickled = (file, chunks, gapMs, served) => ({
  name: 'trickled-art',
  configurePreviewServer({ middlewares }) {
    middlewares.use(async (request, response, next) => {
      if (!request.url.endsWith(file)) return next()
      served.push(request.url)
      const body = await readFile(join(ROOT, 'public/assets/art', file))
      response.writeHead(200, { 'Content-Type': 'image/webp', 'Content-Length': body.length })
      const size = Math.ceil(body.length / chunks)
      for (let from = 0; from < body.length && !response.destroyed; from += size) {
        response.write(body.subarray(from, from + size))
        await sleep(gapMs)
      }
      response.end()
    })
  },
})

async function playWithSlowImage(browser) {
  const served = []
  const slow = await keepingNodeEnv(() => startPreview([trickled(LATE_ART, 8, 1000, served)]))
  try {
    const page = await openPage(browser, DESKTOP)
    await shortenArtSilence(page)
    await page.goto(slow.url)
    await enterBattle(page)
    await page.waitFor(`${artLoading} === undefined`, 'the slow art', ART_WAIT_MS)
    assert.equal(await page.evaluate(bootError), undefined)
    assert.equal(served.length, 1, 'the slow request was cut off and asked again')
    assert.deepEqual(page.problems, [])
    await page.close()
  } finally {
    await slow.close()
  }
}

async function playWithSilentImage(browser, url) {
  const page = await openPage(browser, DESKTOP)
  await shortenArtSilence(page)
  let attempts = 0
  page.on('Fetch.requestPaused', () => attempts++)
  await page.send('Fetch.enable', { patterns: [{ urlPattern: `*${LATE_ART}` }] })
  await page.goto(url)
  await enterBattle(page)
  await page.waitFor(`${bootError} === ${JSON.stringify(ART_ERROR)}`, 'the art error', 4 * SHORTENED_ART_SILENCE_MS)
  await expectOnlyReload(page)
  assert.equal(attempts, 2, 'the silent request was not retried exactly once')
  assertOnlyArtFailures(page)
  await page.close()
}

async function fetchArtOfAWave(browser, url) {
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

async function playWithBrokenScene(browser, url) {
  const page = await openPage(browser, DESKTOP)
  let attempts = 0
  page.on('Fetch.requestPaused', ({ requestId }) => {
    attempts++
    void fulfillWithGarbage(page, requestId)
  })
  await page.send('Fetch.enable', { patterns: [{ urlPattern: '*zones/trucLam/floor.webp' }] })
  await page.goto(url)
  await page.waitFor('globalThis.__voNhan !== undefined', 'the dev handle')
  await enterBattle(page)
  await page.waitFor(`${artMissing} !== undefined`, 'the note about the missing scene', ART_WAIT_MS)
  const before = await page.evaluate(worldTick)
  await sleep(1000)
  assert.ok((await page.evaluate(worldTick)) > before, 'the missing scene held the battle')
  assert.equal(await page.evaluate(bootError), undefined)
  await expectPauseReachable(page)
  assert.equal(attempts, 2, 'the failed file was not retried exactly once')
  assertOnlyArtFailures(page)
  await page.close()
}

async function openWithoutWebgl(url) {
  const browser = await launchChrome(['--disable-gpu', '--disable-software-rasterizer'])
  try {
    const page = await openPage(browser, DESKTOP)
    await page.goto(url)
    await page.waitFor(`${bootError} === ${JSON.stringify(WEBGL_ERROR)}`, 'the WebGL error')
    await page.resize({ width: 800, height: 600 })
    await sleep(1000)
    assert.deepEqual(page.problems, [])
  } finally {
    await browser.close()
  }
}

async function inspectDist() {
  const dist = join(ROOT, 'dist')
  const files = await readdir(dist, { recursive: true, withFileTypes: true })
  for (const file of files.filter((entry) => entry.isFile() && /\.(js|css|html)$/.test(entry.name))) {
    const text = await readFile(join(file.parentPath, file.name), 'utf8')
    for (const devOnly of ['debug-root', '__voNhan']) assert.ok(!text.includes(devOnly), `${file.name} ships ${devOnly}`)
  }
  const art = join(ROOT, 'public/assets/art')
  const sources = await readdir(art, { recursive: true })
  for (const name of sources) {
    const source = await stat(join(art, name))
    if (!source.isFile()) continue
    const shipped = await stat(join(dist, 'assets/art', name))
    assert.equal(shipped.size, source.size, `dist/assets/art/${name} differs`)
  }
}

async function run() {
  await keepingNodeEnv(() => build({ root: ROOT, logLevel: 'error' }))
  const closers = []
  let failed = 0
  const check = async (name, body) => {
    try {
      await body()
      console.log(`PASS ${name}`)
    } catch (error) {
      failed++
      console.log(`FAIL ${name}\n${error.stack ?? error}`)
    }
  }
  try {
    const built = await keepingNodeEnv(startPreview)
    closers.push(built.close)
    const dev = await startDev()
    closers.push(dev.close)
    const browser = await launchChrome()
    closers.push(browser.close)

    await check('1+2 build at 1280x720, docBoGiangHo untouched', () =>
      playBuild(browser, built.url, DESKTOP, {
        first: [1280, 720, '1280px', '720px'],
        resizedTo: { width: 1000, height: 700, deviceScaleFactor: 3 },
        resized: [2000, 1400, '1000px', '700px'],
      }))
    await check('1+2 build at 360x800 touch, docBoGiangHo untouched', () =>
      playBuild(browser, built.url, PHONE, {
        first: [540, 1200, '360px', '800px'],
        resizedTo: { width: 800, height: 360 },
        resized: [1200, 540, '800px', '360px'],
      }))
    await check('3 dev: hide and show the tab keeps one clock', () => playDev(browser, dev.url))
    await check('4a blocked *.png: battle held, reload offered, then runs', () => playWithoutImages(browser, dev.url))
    await check('4b late picture: battle held, retried once, then runs', () => playWithLateImage(browser, dev.url))
    await check('4c build, corrupt picture: reload offered', () => playWithBrokenImage(browser, built.url))
    await check('4d dev: a jump to wave 24 fetches its zone while paused', () => fetchArtOfAWave(browser, dev.url))
    await check('4e dev, corrupt zone floor: note shown, battle goes on', () => playWithBrokenScene(browser, dev.url))
    await check('4f build, picture never answered: timed out twice, reload offered', () =>
      playWithSilentImage(browser, built.url))
    await check('4g build, picture trickling in: not timed out while data arrives', () => playWithSlowImage(browser))
    await check('5 no WebGL: WebGL error shown', () => openWithoutWebgl(built.url))
    await check('6 dist has no debug code and all art', inspectDist)
    await check('9 v1 options carried over, docBoGiangHo untouched', () => carryOverV1Options(browser, built.url))
    for (const viewport of [PHONE, DESKTOP]) {
      const size = `${viewport.width}x${viewport.height}`
      await check(`7 menus at ${size}: fit, 44px buttons, v1 font`, () => checkMenuLayout(browser, built.url, viewport))
      await check(`8 skill tree at ${size}: fits, 44px buttons`, () => checkSkillTreeLayout(browser, dev.url, viewport))
      await check(`10 run screens at ${size}: fit, 44px buttons, none covered`, () => checkRunLayout(browser, dev.url, viewport))
    }
  } finally {
    for (const close of closers.reverse()) await close()
  }
  process.exitCode = failed ? 1 : 0
}

closeOnSignals()
await run()

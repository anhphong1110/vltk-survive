import assert from 'node:assert/strict'
import { readFile, readdir, stat } from 'node:fs/promises'
import { createServer as createSocketServer } from 'node:net'
import { join, resolve } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { build, createServer, preview } from 'vite'
import { launchChrome, openPage } from './chrome.mjs'
import { checkMenuLayout, checkSkillTreeLayout } from './layout.mjs'

const ROOT = resolve(import.meta.dirname, '../..')
const HOST = '127.0.0.1'
const ART_ERROR = 'Không tải được hình của game. Hãy kiểm tra mạng rồi tải lại trang.'
const WEBGL_ERROR =
  'Trình duyệt này không bật WebGL nên game không vẽ được trận đánh. Hãy bật tăng tốc phần cứng hoặc dùng trình duyệt khác.'
const V1_SAVE = JSON.stringify({ version: 1, silver: 4321, note: 'Võ Nhân v1' })
const DESKTOP = { width: 1280, height: 720 }
const PHONE = { width: 360, height: 800, density: 3, touch: true }

const bootError = `document.querySelector('.boot-error')?.textContent`
const hud = `document.querySelector('.hud') !== null`

async function freePort() {
  const server = createSocketServer()
  await new Promise((done) => server.listen(0, HOST, done))
  const { port } = server.address()
  await new Promise((done) => server.close(done))
  return port
}

async function startPreview() {
  const port = await freePort()
  const server = await preview({ root: ROOT, logLevel: 'warn', preview: { host: HOST, port, strictPort: true } })
  return { url: `http://${HOST}:${port}/`, close: () => server.close() }
}

async function startDev() {
  const port = await freePort()
  const server = await createServer({ root: ROOT, logLevel: 'warn', server: { host: HOST, port, strictPort: true } })
  await server.listen()
  return { url: `http://${HOST}:${port}/`, close: () => server.close() }
}

async function enterBattle(page) {
  await page.click('Ván mới')
  await page.click('Bắt đầu')
  await page.waitFor(hud, 'the battle HUD')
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
  await sleep(3000)

  assert.equal(await page.evaluate(hud), true, 'the battle HUD disappeared')
  assert.equal(await page.evaluate(bootError), undefined)
  const art = [...page.responses].filter(([address]) => address.includes('/assets/art/'))
  assert.ok(art.some(([address]) => address.endsWith('.webp')), 'no backdrop was requested')
  assert.deepEqual(art.filter(([, status]) => status !== 200), [], 'some art did not load')
  await expectCanvas(page, sizes.first)
  await page.resize(sizes.resizedTo)
  await expectCanvas(page, sizes.resized)
  assert.equal(await page.evaluate(`localStorage.getItem('docBoGiangHo')`), V1_SAVE, 'docBoGiangHo changed')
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

async function playDev(browser, url) {
  const page = await openPage(browser, DESKTOP)
  await page.goto(url)
  await page.waitFor('globalThis.__voNhan !== undefined', 'the dev handle')
  await enterBattle(page)
  await page.waitFor('globalThis.__voNhan.renderer.host.layers !== null', 'the art layers')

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
  const dry = await page.evaluate(activeImages)
  assert.ok(dry >= 1, 'no backdrop is visible')
  for (const [wave, weather] of [[5, 'rain'], [16, 'snow']]) {
    await page.evaluate(`globalThis.__voNhan.sandbox.jumpToWave(${wave})`)
    await page.waitFor(`${activeImages} > ${dry} + 20`, `${weather} on wave ${wave}`, 5000)
  }
  assert.deepEqual(page.problems, [])
  await page.close()
}

const expectedNetworkFailure = (problem) => problem.startsWith('network: Failed to load resource')

async function playWithoutImages(browser, url) {
  const page = await openPage(browser, DESKTOP)
  await page.send('Network.setBlockedURLs', { urls: ['*.png'] })
  await page.goto(url)
  await page.waitFor(`${bootError} === ${JSON.stringify(ART_ERROR)}`, 'the art error')
  await enterBattle(page)
  await sleep(1000)
  assert.deepEqual(page.problems.filter((problem) => !expectedNetworkFailure(problem)), [])
  await page.close()
}

async function playWithBrokenImage(browser, url) {
  const page = await openPage(browser, DESKTOP)
  page.on('Fetch.requestPaused', ({ requestId }) => {
    void page.send('Fetch.fulfillRequest', {
      requestId,
      responseCode: 200,
      responseHeaders: [{ name: 'Content-Type', value: 'image/webp' }],
      body: Buffer.from('not an image').toString('base64'),
    })
  })
  await page.send('Fetch.enable', { patterns: [{ urlPattern: '*stage/day.webp' }] })
  await page.goto(url)
  await page.waitFor(`${bootError} === ${JSON.stringify(ART_ERROR)}`, 'the art error')
  await enterBattle(page)
  await sleep(1000)
  assert.deepEqual(page.problems.filter((problem) => !problem.includes('Failed to process file')), [])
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

async function keepingNodeEnv(start) {
  const nodeEnv = process.env.NODE_ENV
  try {
    return await start()
  } finally {
    if (nodeEnv === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = nodeEnv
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
    await check('4a blocked *.png: menu works, art error shown', () => playWithoutImages(browser, built.url))
    await check('4b corrupt backdrop: menu works, art error shown', () => playWithBrokenImage(browser, built.url))
    await check('5 no WebGL: WebGL error shown', () => openWithoutWebgl(built.url))
    await check('6 dist has no debug code and all art', inspectDist)
    for (const viewport of [PHONE, DESKTOP]) {
      const size = `${viewport.width}x${viewport.height}`
      await check(`7 menus at ${size}: fit, 44px buttons, v1 font`, () => checkMenuLayout(browser, built.url, viewport))
      await check(`8 skill tree at ${size}: fits, 44px buttons`, () => checkSkillTreeLayout(browser, dev.url, viewport))
    }
  } finally {
    for (const close of closers.reverse()) await close()
  }
  process.exitCode = failed ? 1 : 0
}

for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => process.exit(1))
await run()

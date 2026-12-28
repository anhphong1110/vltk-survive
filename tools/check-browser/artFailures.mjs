import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { openPage } from './chrome.mjs'
import {
  ART_WAIT_MS,
  DESKTOP,
  artLoading,
  artMissing,
  artState,
  bootError,
  enterBattle,
  pressKey,
  worldTick,
} from './game.mjs'
import { ROOT, keepingNodeEnv, startPreview } from './server.mjs'

const ART_ERROR = 'Không tải được hình của game. Hãy kiểm tra mạng rồi tải lại trang.'
const ART_SILENCE_MS = 60_000
const SHORTENED_ART_SILENCE_MS = 3000
const LATE_ART = 'con-lon/pillar.webp'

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

export async function playWithoutImages(browser, url) {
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

export async function playWithLateImage(browser, url) {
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

export async function playWithBrokenImage(browser, url) {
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

export async function playWithSlowImage(browser) {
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

export async function playWithSilentImage(browser, url) {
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

export async function playWithBrokenScene(browser, url) {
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

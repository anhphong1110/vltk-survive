import assert from 'node:assert/strict'
import { readFile, readdir, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { launchChrome, openPage } from './chrome.mjs'
import { ART_WAIT_MS, DESKTOP, artFiles, artLoading, bootError, enterBattle, hud } from './game.mjs'
import { ROOT } from './server.mjs'

const WEBGL_ERROR =
  'Trình duyệt này không bật WebGL nên game không vẽ được trận đánh. Hãy bật tăng tốc phần cứng hoặc dùng trình duyệt khác.'
const V1_SAVE = JSON.stringify({ version: 1, silver: 4321, note: 'Võ Nhân v1' })

async function waitForArt(page, url) {
  const expected = [...await artFiles(), ...await artFiles('sect:huyenLoi')]
    .map((file) => new URL(`assets/art/${file}`, url).href)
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

export async function playBuild(browser, url, viewport, sizes) {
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

export async function carryOverV1Options(browser, url) {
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

export async function openWithoutWebgl(url) {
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

export async function inspectDist() {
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

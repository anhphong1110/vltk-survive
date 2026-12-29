import { build } from 'vite'
import {
  playWithBrokenImage,
  playWithBrokenScene,
  playWithLateImage,
  playWithSilentImage,
  playWithSlowImage,
  playWithoutImages,
} from './artFailures.mjs'
import { launchChrome } from './chrome.mjs'
import { fetchArtOfAWave, playDev, playFireSect } from './devPlay.mjs'
import { DESKTOP, PHONE } from './game.mjs'
import { checkMenuLayout, checkSkillTreeLayout } from './layout.mjs'
import { checkRunLayout } from './runLayout.mjs'
import { checkReviewPage } from './review.mjs'
import { ROOT, closeOnSignals, keepingNodeEnv, startDev, startPreview } from './server.mjs'
import { carryOverV1Options, inspectDist, openWithoutWebgl, playBuild } from './shippedBuild.mjs'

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
    await check('3b dev: a Liệt Hỏa run shows the portraits and draws Tô Yến', () => playFireSect(browser, dev.url))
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
    await check('11 review page: its five sections load, effects play', () => checkReviewPage(browser))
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

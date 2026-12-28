import assert from 'node:assert/strict'
import { openPage } from './chrome.mjs'
import { enterBattle } from './game.mjs'
import { expectLayout } from './layout.mjs'

const RESULT_BUTTON = '.screen-result button'
const MIN_FALL_MS = 500

const STOCK_UP = `(() => {
  const { shell } = globalThis.__voNhan
  const { run } = shell.session
  run.gold = 1e6
  for (let visit = 0; visit < 12; visit++) {
    run.state().shop.offers.forEach((_, index) => shell.dispatch({ type: 'buyOffer', index }))
    shell.dispatch({ type: 'rerollShop' })
  }
})()`

const PICK_SOCKETED_ITEM = `[...document.querySelectorAll('.screen-forge .bench-picker .gear-button')].some((item) => {
  item.click()
  return document.querySelector('.gem-options button:not(:disabled)') !== null
})`

const TAKE_LAST_OPTION = `[...document.querySelectorAll('.screen-event .choice-card [aria-disabled="false"]')].at(-1).click()`

const CHOOSE_EVENT_ROUTE = `(() => {
  const branch = [...document.querySelectorAll('.path-branch')].find((card) => card.textContent.includes('Biến cố'))
  branch?.querySelector('.path-choose').click()
  return branch !== undefined
})()`

const FALL = `new Promise((done) => {
  const { shell } = globalThis.__voNhan
  let fellAt = null
  const step = () => {
    if (fellAt === null && shell.session.phase === 'defeat') fellAt = performance.now()
    if (fellAt === null) {
      const { hero } = shell.session.sim.snapshot
      hero.hp = Math.min(hero.hp, 1)
    } else if (document.querySelector('${RESULT_BUTTON}') !== null) {
      return done(performance.now() - fellAt)
    }
    requestAnimationFrame(step)
  }
  step()
})`

const dispatch = (page, action) => page.evaluate(`globalThis.__voNhan.shell.dispatch(${JSON.stringify(action)})`)

const press = (page, selector) => page.evaluate(`document.querySelector('${selector}').click()`)

const jumpToWave = (page, wave) => page.evaluate(`globalThis.__voNhan.sandbox.jumpToWave(${wave})`)

const clearWave = (page) => page.evaluate('globalThis.__voNhan.sandbox.clearWave()')

async function walkPauseMenus(page) {
  await dispatch(page, { type: 'pause' })
  await expectLayout(page, 'pause')
  await dispatch(page, { type: 'openSettings' })
  await expectLayout(page, 'settings')
  await dispatch(page, { type: 'openCredits' })
  await expectLayout(page, 'credits')
  for (let depth = 0; depth < 3; depth++) await dispatch(page, { type: 'back' })
}

async function walkCamp(page) {
  await clearWave(page)
  await page.waitFor(`document.querySelector('.screen-shop') !== null`, 'the shop')
  await page.evaluate(STOCK_UP)
  await expectLayout(page, 'shop', 'shop gear')
  await page.click('Chỉ số (Đan Dược)')
  await expectLayout(page, 'shop', 'shop pills')
  await dispatch(page, { type: 'openInventory' })
  await expectLayout(page, 'inventory')
  await dispatch(page, { type: 'back' })
  await walkForge(page)
}

async function walkForge(page) {
  await dispatch(page, { type: 'enterForge' })
  await expectLayout(page, 'forge', 'forge enhance')
  await page.click('Khảm ngọc')
  assert.ok(await page.evaluate(PICK_SOCKETED_ITEM), 'no item offers the gem picker')
  await expectLayout(page, 'forge', 'gem picker')
  await press(page, '.gem-options button:not(:disabled)')
  await expectLayout(page, 'forge', 'gem preview')
  await page.click('Tái luyện & Đổi hành')
  await expectLayout(page, 'forge', 'element picker')
  await press(page, '.element-picker button:not(:disabled)')
  await expectLayout(page, 'forge', 'element preview')
}

async function walkJourney(page) {
  await jumpToWave(page, 2)
  await clearWave(page)
  await expectLayout(page, 'path')
  assert.ok(await page.evaluate(CHOOSE_EVENT_ROUTE), 'no route leads to an event')
  await expectLayout(page, 'event')
  await page.evaluate(TAKE_LAST_OPTION)
  await page.waitFor(`document.querySelector('.screen-event .result-list') !== null`, 'the event result')
  await expectLayout(page, 'event', 'event result')
  await press(page, '.screen-event [data-primary]')
  await expectLayout(page, 'rest')
}

async function walkResults(page) {
  await jumpToWave(page, 20)
  const fallMs = await page.evaluate(FALL)
  assert.ok(fallMs >= MIN_FALL_MS, `a result button was mounted ${Math.round(fallMs)} ms after the fall`)
  await expectLayout(page, 'result', 'defeat')
  await jumpToWave(page, 30)
  await clearWave(page)
  await expectLayout(page, 'result', 'victory')
}

export async function checkRunLayout(browser, url, viewport) {
  const page = await openPage(browser, viewport)
  await page.goto(url)
  await page.waitFor('globalThis.__voNhan !== undefined', 'the dev handle')
  await enterBattle(page)
  await page.waitFor(`globalThis.__voNhan.renderer.artState === 'ready'`, 'the art')
  await walkPauseMenus(page)
  await walkCamp(page)
  await walkJourney(page)
  await walkResults(page)
  assert.deepEqual(page.problems, [])
  await page.close()
}

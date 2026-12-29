import assert from 'node:assert/strict'
import { setTimeout as sleep } from 'node:timers/promises'
import { openPage } from './chrome.mjs'

const measure = (screen) => `(() => {
  const width = window.innerWidth
  const shown = [...document.querySelectorAll('.app-view *')].filter(
    (el) => el.checkVisibility() && el.getClientRects().length > 0 && !el.closest('[inert]'))
  const scrollsSideways = (el) => {
    for (let parent = el.parentElement; parent && !parent.matches('.screen'); parent = parent.parentElement) {
      if (['auto', 'scroll'].includes(getComputedStyle(parent).overflowX)) return true
    }
    return false
  }
  const describe = (el) => {
    const { width, height, left } = el.getBoundingClientRect()
    const text = el.textContent.trim().slice(0, 30)
    return el.tagName + '.' + el.getAttribute('class') + ' "' + text + '" ' + [left, width, height].map(Math.round)
  }
  const spills = shown.filter((el) => {
    const { left, right } = el.getBoundingClientRect()
    return !scrollsSideways(el) && (left < -0.5 || right > width + 0.5)
  })
  const scrollers = [document.documentElement, ...shown.filter((el) => el.matches('.screen, .panel'))]
  const buttons = shown.filter((el) => el.tagName === 'BUTTON')
  const overflowing = [...new Set([...spills, ...scrollers.filter((el) => el.scrollWidth > width)])].map(describe)
  const small = buttons.filter((el) => {
    const box = el.getBoundingClientRect()
    return box.width < 43.99 || box.height < 43.99
  }).map(describe)
  const reveal = (el) => {
    for (let parent = el.parentElement; parent; parent = parent.parentElement) {
      const { overflowX, overflowY } = getComputedStyle(parent)
      const box = el.getBoundingClientRect()
      const frame = parent.getBoundingClientRect()
      if (['auto', 'scroll'].includes(overflowY)) parent.scrollTop += box.y + box.height / 2 - frame.y - frame.height / 2
      if (['auto', 'scroll'].includes(overflowX)) parent.scrollLeft += box.x + box.width / 2 - frame.x - frame.width / 2
    }
  }
  const root = document.querySelector('.screen-${screen}:not(.leaving)')
  const covered = buttons.filter((el) => {
    if (!root.contains(el) || el.disabled || el.getAttribute('aria-disabled') === 'true') return false
    reveal(el)
    const { x, y, width, height } = el.getBoundingClientRect()
    return !el.contains(document.elementFromPoint(x + width / 2, y + height / 2))
  }).map(describe)
  return { overflowing, small, covered, buttons: buttons.filter((el) => root.contains(el)).length }
})()`

const FONT = `document.fonts.ready.then(() => ({
  check: document.fonts.check('16px "Be Vietnam Pro"', 'Ộ'),
  loaded: [...new Set([...document.fonts]
    .filter((face) => face.family.replaceAll('"', '') === 'Be Vietnam Pro' && face.status === 'loaded')
    .map((face) => face.weight))].sort(),
}))`

export async function expectLayout(page, screen, state = screen) {
  await page.waitFor(`document.querySelector('.screen-${screen}:not(.leaving)') !== null`, `the ${state} screen`)
  await sleep(400)
  const { overflowing, small, covered, buttons } = await page.evaluate(measure(screen))
  assert.ok(buttons > 0, `no buttons on the ${state} screen`)
  assert.deepEqual(overflowing, [], `${state} overflows sideways`)
  assert.deepEqual(small, [], `${state} has buttons under 44x44`)
  assert.deepEqual(covered, [], `${state} has covered buttons`)
}

export async function checkMenuLayout(browser, url, viewport) {
  const page = await openPage(browser, viewport)
  await page.goto(url)
  await expectLayout(page, 'title')
  assert.deepEqual(await page.evaluate(FONT), { check: true, loaded: ['500', '700'] })
  assert.ok(
    [...page.responses].some(([address, status]) => address.endsWith('stage/night.webp') && status === 200),
    'the title has no night art',
  )
  for (const [label, screen] of [['Cài đặt', 'settings'], ['Bộ Sưu Tập', 'codex'], ['Lịch sử', 'history'], ['Ván mới', 'sects']]) {
    await page.click(label)
    await expectLayout(page, screen)
    await page.click('Quay lại')
    await page.waitFor(`document.querySelector('.screen-${screen}') === null`, `the ${screen} screen to close`)
  }
  assert.deepEqual(page.problems, [])
  await page.close()
}

export async function checkSkillTreeLayout(browser, url, viewport) {
  const page = await openPage(browser, viewport)
  await page.goto(url)
  await page.waitFor('globalThis.__voNhan !== undefined', 'the dev handle')
  await page.click('Ván mới')
  await page.click('Bắt đầu')
  await page.waitFor(`document.querySelector('.hud') !== null`, 'the battle HUD')
  await page.evaluate('globalThis.__voNhan.sandbox.clearWave()')
  await page.click('Kỹ năng')
  await expectLayout(page, 'skilltree')
  assert.deepEqual(page.problems, [])
  await page.close()
}

import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { runnerImport } from 'vite'
import { ROOT } from './server.mjs'

export const DESKTOP = { width: 1280, height: 720 }
export const PHONE = { width: 360, height: 800, density: 3, touch: true }
export const ART_WAIT_MS = 30_000

export const hud = `document.querySelector('.hud') !== null`
export const bootError = `document.querySelector('.boot-error')?.textContent`
export const worldTick = `globalThis.__voNhan.shell.session.sim.snapshot.tick`
export const artState = `globalThis.__voNhan?.renderer.artState`
export const artLoading = `document.querySelector('.art-loading')?.textContent`
export const artMissing = `document.querySelector('.art-missing')?.textContent`
export const zoneArt = (scene) => `globalThis.__voNhan.renderer.host.art.has('zone:${scene}')`

export async function artFiles(group = 'common') {
  const { module } = await runnerImport(join(ROOT, 'src/art/artGroups.ts'))
  return module.filesOf(group)
}

export async function pressKey(page, code, key, holdMs) {
  const event = { code, key, windowsVirtualKeyCode: key.toUpperCase().charCodeAt(0) }
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', ...event })
  await sleep(holdMs)
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...event })
}

export async function enterBattle(page) {
  await page.click('Ván mới')
  await page.click('Bắt đầu')
  await page.waitFor(hud, 'the battle HUD')
}

export async function enterFireSect(page, url) {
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
}

export async function enterSandbox(page, url) {
  await page.goto(url)
  await page.waitFor('globalThis.__voNhan !== undefined', 'the dev handle')
  await enterBattle(page)
  await page.waitFor(`globalThis.__voNhan.renderer.artState === 'ready'`, 'the art')
  await page.evaluate('globalThis.__voNhan.sandbox.setGodMode(true)')
}

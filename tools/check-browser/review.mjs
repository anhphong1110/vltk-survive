import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { build } from 'vite'
import { openPage } from './chrome.mjs'
import { DESKTOP } from './game.mjs'
import { ROOT, keepingNodeEnv, startPreview } from './server.mjs'

const CONFIG = resolve(ROOT, 'review/vite.config.ts')
const SECTIONS = ['heroes', 'foes', 'effects', 'zones', 'icons']

export async function checkReviewPage(browser) {
  await keepingNodeEnv(() => build({ configFile: CONFIG, logLevel: 'error' }))
  const server = await keepingNodeEnv(() => startPreview([], { configFile: CONFIG }))
  const page = await openPage(browser, DESKTOP)
  try {
    await page.goto(server.url)
    for (const id of SECTIONS) {
      await page.waitFor(`(() => {
        const section = document.getElementById('${id}')
        section?.scrollIntoView()
        return section?.dataset.state === 'ready'
      })()`, `the ${id} section to load`)
      if (id === 'effects') {
        await page.waitFor(`/Đã tung: [1-9]/.test(document.querySelector('#effects .now').textContent)`,
          'the first effect to play')
      }
    }
    const notices = await page.evaluate(`[...document.querySelectorAll('.status')].map((note) => note.textContent).join('')`)
    assert.equal(notices, '')
    assert.deepEqual(page.problems, [])
  } finally {
    await page.close()
    await server.close()
  }
}

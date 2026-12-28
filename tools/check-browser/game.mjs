export const hud = `document.querySelector('.hud') !== null`
export const bootError = `document.querySelector('.boot-error')?.textContent`

export async function enterBattle(page) {
  await page.click('Ván mới')
  await page.click('Bắt đầu')
  await page.waitFor(hud, 'the battle HUD')
}

export async function enterSandbox(page, url) {
  await page.goto(url)
  await page.waitFor('globalThis.__voNhan !== undefined', 'the dev handle')
  await enterBattle(page)
  await page.waitFor('globalThis.__voNhan.renderer.host.layers !== null', 'the art layers')
  await page.evaluate('globalThis.__voNhan.sandbox.setGodMode(true)')
}
